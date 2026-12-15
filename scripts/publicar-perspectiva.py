"""Validate a ready editorial PR and publish it with the existing Pages source."""
from datetime import date, datetime
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
from urllib.error import URLError
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

SITE = 'https://yakarnegocios.github.io/yakar-web/'
REPO = os.environ.get('GITHUB_REPOSITORY', 'yakarnegocios/yakar-web')
LIMA = ZoneInfo('America/Lima')
GATE = 'scripts/verificar-ventana-publicacion.sh'
NOTICE_ID = 'id="aviso-mantenimiento"'
HEADER = '    <header class="header">'
NOTICE = ('    <p id="aviso-mantenimiento" role="status" style="margin:0;padding:0.65rem 1rem;'
          'text-align:center;background:#193960;color:#fff">Estamos actualizando la web de YAKAR. '
          'Puedes seguir consultando el sitio durante el mantenimiento.</p>\n')


def run(*args, cwd=None, data=None):
    return subprocess.run(args, cwd=cwd, input=data, check=True, stdout=subprocess.PIPE,
                          timeout=180).stdout


def git(*args, data=None):
    return run('git', *args, data=data).decode().strip()


def api(path):
    return json.loads(run('gh', 'api', f'repos/{REPO}/{path}'))


def check_window(starting=False):
    run('bash', GATE)
    now = datetime.now(LIMA)
    if now.weekday() != 6 or (now.hour, now.minute) < (2, 0):
        raise RuntimeError('La publicación editorial abre el domingo a las 02:00 de Lima.')
    if starting and (now.hour, now.minute) >= (3, 35):
        raise RuntimeError('La ventana editorial no deja tiempo para verificar y retirar el aviso.')


def candidate(edition):
    ref = f'editorial/perspectiva-{edition}'
    prs = api(f'pulls?state=open&base=main&head={REPO.split("/")[0]}:{ref}')
    ready = [pr for pr in prs if not pr['draft'] and pr['head']['repo']['full_name'] == REPO]
    if len(ready) != 1:
        raise RuntimeError(f'{edition}: se necesita un PR editorial listo en {ref}.')
    pr = ready[0]
    git('fetch', 'origin', f'refs/pull/{pr["number"]}/head')
    head = git('rev-parse', 'FETCH_HEAD')
    if head != pr['head']['sha']:
        raise RuntimeError('La revisión del PR cambió. Repite el laboratorio.')
    base = git('rev-parse', 'origin/main')
    tree = git('merge-tree', '--write-tree', base, head)
    expected = {'index.html', 'perspectiva/index.html', f'perspectiva/{edition}.html',
                'sitemap.xml', 'js/analytics-consent.js'}
    actual = set(git('diff', '--name-only', base, tree).splitlines())
    if actual != expected or git('ls-tree', base, f'perspectiva/{edition}.html'):
        raise RuntimeError('La candidata incluye cambios ajenos o una edición ya existente.')
    return pr['number'], base, head, tree


def validate(tree, edition):
    with tempfile.TemporaryDirectory(prefix='perspectiva-') as folder:
        run('tar', '-xf', '-', '-C', folder, data=run('git', 'archive', tree))
        for script in ['tools/check-links.py', 'tools/check-brand.py']:
            run(sys.executable, script, cwd=folder)
        root = Path(folder)
        relative = f'perspectiva/{edition}.html'
        article = (root / relative).read_text()
        home = (root / 'index.html').read_text()
        archive = (root / 'perspectiva/index.html').read_text()
        analytics = (root / 'js/analytics-consent.js').read_text()
        if not all(f'id="{anchor}"' in article and f'{relative}#{anchor}' in home
                   for anchor in ['suministros', 'servicios', 'proyectos']):
            raise RuntimeError('La portada y los tres artículos deben enlazarse.')
        if (article.count('Criterio YAKAR:') < 3 or
                f'"datePublished":"{edition}"' not in article or
                f'href="{edition}.html"' not in archive or f"'/yakar-web/{relative}'" not in analytics):
            raise RuntimeError('Comprueba la fecha, el criterio, el archivo y el consentimiento.')


def change_notice(tree, show):
    html = run('git', 'show', f'{tree}:index.html').decode()
    lines = html.splitlines(keepends=True)
    existing = [line for line in lines if NOTICE_ID in line]
    if len(existing) > 1 or (existing and not existing[0].lstrip().startswith('<p ')):
        raise RuntimeError('La portada tiene un aviso que requiere revisión.')
    if bool(existing) == show:
        return git('rev-parse', f'{tree}^{{tree}}')
    new = html.replace(HEADER, NOTICE + HEADER, 1) if show else html.replace(existing[0], '', 1)
    if new == html:
        raise RuntimeError('No se pudo actualizar el aviso de portada.')
    with tempfile.TemporaryDirectory(prefix='yakar-index-') as folder:
        env = dict(os.environ, GIT_INDEX_FILE=str(Path(folder) / 'index'))
        blob = git('hash-object', '-w', '--stdin', data=new.encode())
        subprocess.run(['git', 'read-tree', tree], env=env, check=True)
        subprocess.run(['git', 'update-index', '--cacheinfo', f'100644,{blob},index.html'],
                       env=env, check=True)
        return subprocess.check_output(['git', 'write-tree'], env=env, text=True).strip()


def commit(tree, message, *parents):
    args = [item for parent in parents for item in ('-p', parent)]
    return git('commit-tree', tree, *args, '-m', message)


def push(expected, target):
    remote = git('ls-remote', 'origin', 'refs/heads/main').split()
    if not remote or remote[0] != expected:
        raise RuntimeError('main cambió durante la publicación. Se preservó el cambio ajeno.')
    check_window()
    git('push', 'origin', f'{target}:refs/heads/main')
    print(f'Publicación de {target}', flush=True)


def verify(target, paths):
    for _ in range(26):
        deployments = api('deployments?environment=github-pages&per_page=10')
        deployment = next((d for d in deployments if d['sha'] == target), None)
        if deployment:
            statuses = api(f'deployments/{deployment["id"]}/statuses')
            if statuses and statuses[0]['state'] in {'error', 'failure'}:
                raise RuntimeError(f'Falló GitHub Pages para {target}.')
            if statuses and statuses[0]['state'] == 'success':
                try:
                    for path in paths:
                        url = SITE + ('' if path == 'index.html' else path)
                        request = Request(f'{url}?verificacion={target[:12]}',
                                          headers={'Cache-Control': 'no-cache'})
                        with urlopen(request, timeout=12) as response:
                            if response.read() != run('git', 'show', f'{target}:{path}'):
                                break
                    else:
                        print(statuses[0]['log_url'], flush=True)
                        return
                except (URLError, TimeoutError):
                    pass
        time.sleep(8)
    raise RuntimeError(f'No se verificó la versión pública de {target}.')


def publish(edition, number, base, head, tree):
    if head != os.environ['YAKAR_CANDIDATA_VALIDADA']:
        raise RuntimeError('El PR cambió después del laboratorio.')
    check_window(starting=True)
    original = change_notice(base, False)
    base_notice = change_notice(base, True)
    notice = base if base_notice == git('rev-parse', f'{base}^{{tree}}') else commit(
        base_notice, 'Mostrar aviso temporal de mantenimiento de YAKAR', base)
    merged_tree = change_notice(tree, True)
    integrated = commit(merged_tree, f'Merge pull request #{number}\n\nPerspectiva YAKAR · {edition}',
                        notice, head)
    clean = commit(change_notice(tree, False), 'Retirar el aviso temporal de mantenimiento de YAKAR',
                   integrated)
    paths = ['index.html', 'perspectiva/index.html', f'perspectiva/{edition}.html',
             'sitemap.xml', 'js/analytics-consent.js']
    current = base
    try:
        if notice != base:
            push(base, notice)
        current = notice
        verify(notice, ['index.html'])
        push(notice, integrated)
        current = integrated
        verify(integrated, paths)
        push(integrated, clean)
        current = clean
        verify(clean, paths)
    except Exception:
        if current in {notice, integrated}:
            restore = commit(original, 'Restaurar la versión anterior de YAKAR', current)
            push(current, restore)
            verify(restore, ['index.html'])
        raise


def main():
    mode = sys.argv[1]
    if mode not in {'laboratorio', 'publicar'}:
        raise RuntimeError('Modo desconocido.')
    now = datetime.now(LIMA).date()
    override = os.environ.get('YAKAR_FECHA_LAB') if mode == 'laboratorio' else None
    edition = date.fromisoformat(override).isoformat() if override else now.isoformat()
    git('fetch', 'origin', 'refs/heads/main:refs/remotes/origin/main')
    number, base, head, tree = candidate(edition)
    validate(tree, edition)
    print(f'Laboratorio aprobado para el PR #{number} en {head}.', flush=True)
    if mode == 'laboratorio':
        output = os.environ.get('GITHUB_OUTPUT')
        if output:
            with open(output, 'a') as f:
                f.write(f'sha={head}\n')
        return
    git('config', 'user.name', 'YAKAR Publicaciones')
    git('config', 'user.email', 'publicaciones@users.noreply.github.com')
    publish(edition, number, base, head, tree)


if __name__ == '__main__':
    main()

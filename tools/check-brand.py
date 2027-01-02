"""Run with Python and PyMuPDF before releasing YAKAR publications."""
from pathlib import Path
import fitz

root = Path(__file__).resolve().parents[1] / 'documentos'
files = set(root.rglob('*.pdf'))
required = {'yakar-' + name + '.pdf' for name in (
    'brochure-a4', 'brochure-movil', 'catalogo-comercial', 'carta-presentacion', 'ejemplo-propuesta', 'ficha-proveedor')}
errors = list(required - {p.name for p in files})
logos = set()
for path in sorted(files):
    with fitz.open(path) as pdf:
        for page in pdf:
            label = f'{path.name} p. {page.number+1}'
            text = ' '.join(page.get_text().split())
            for term in ('Yakar Negocios E.I.R.L.', 'RUC 20612733261', 'Cumplir es parte del producto.'):
                if term not in text:
                    errors.append(f'{label} falta {term}')
            images = [i for i in page.get_image_info(hashes=True)
                      if i['bbox'][1] < 75 and 3.50 < i['width']/i['height'] < 3.65]
            if len(images) != 1:
                errors.append(f'{label} revisar logo de cabecera')
            else:
                logos.add(images[0]['digest'])
            print(label)
if logos != {bytes.fromhex('e22a43f8c4c228d7e1a60ed6a219664e')}:
    errors.append('Logo ausente o inconsistente')
if errors:
    raise SystemExit('\n'.join(errors))

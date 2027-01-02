from pathlib import Path
from io import BytesIO
from PIL import Image
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib import colors
from reportlab.lib.colors import HexColor, white
from reportlab.lib.utils import ImageReader
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.lib.pagesizes import A4
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF
import json
ROOT=Path(__file__).resolve().parents[1]; OUT=ROOT/'documentos'; OUT.mkdir(exist_ok=True); ASSET=ROOT/'assets'; F=Path('/usr/share/fonts/truetype/noto')
for name,file in [('Regular','NotoSans-Regular.ttf'),('Bold','NotoSans-Bold.ttf')]:pdfmetrics.registerFont(TTFont(name,str(F/file)))
NAVY=HexColor('#1B3A6B'); INK=HexColor('#20354F'); MUTED=HexColor('#536783'); PALE=HexColor('#F1F5FA'); RULE=HexColor('#CBD7E5')
SITE='https://yakarnegocios.github.io/yakar-web/'; WA='https://wa.me/51973669004'; MAIL='negocios.yakar@gmail.com'; PHONE='+51 973 669 004'; LEGAL='Yakar Negocios E.I.R.L. · RUC 20612733261 · Lima, Perú'; MOTTO='Cumplir es parte del producto.'
FAMILIES=[
 dict(title='Señalización y visibilidad',img='senalizacion.webp',short='Letreros, pinturas especiales, tachones y accesorios para flotas.',examples=['Letreros y señalización de distintas dimensiones.','Pinturas especiales de demarcación, tachones, conos y delineadores.','Pértigas, luces estroboscópicas, cintas y cuñas para flotas.'],spec='Uso, medidas, material, cantidad y destino.'),
 dict(title='Uniformes y textil industrial',img='uniformes-r07.webp',short='Polos, camisas, pantalones y textiles personalizados.',examples=['Polos, camisas y pantalones corporativos.','Uniformes institucionales y textiles personalizados.','Prendas por talla, tela y diseño solicitado.'],spec='Prenda, tallas, material, personalización, cantidad y muestra cuando corresponda.'),
 dict(title='Herramientas y suministros industriales',img='herramientas.webp',short='Herramientas, abrasivos, fijaciones, repuestos y consumibles.',examples=['Herramientas manuales y eléctricas.','Abrasivos, fijaciones y componentes.','Repuestos y consumibles de mantenimiento.'],spec='Marca o modelo, medida, unidad y cantidad.'),
 dict(title='Equipamiento industrial',img='equipamiento.webp',short='Generadores, compresores, bombas e hidrolavadoras.',examples=['Grupos electrógenos y compresores.','Bombas e hidrolavadoras.','Equipos eléctricos según aplicación.'],spec='Modelo o uso, potencia requerida, condiciones de operación y destino.'),
 dict(title='Almacenamiento y logística',img='almacenamiento.webp',short='Estanterías, contenedores, embalajes y carros.',examples=['Anaqueles, estanterías y contenedores.','Cajas, cintas y materiales de embalaje.','Carros y soluciones de movimiento interno.'],spec='Medidas, capacidad, material, carga, cantidad y destino.'),
 dict(title='Izaje y sujeción',img='izaje-r07.webp',short='Eslingas, grilletes, tecles, cadenas y accesorios. Referencias GORILA, de origen chileno.',examples=['Eslingas, grilletes, cadenas y accesorios.','Tecles y soluciones de sujeción de cargas.','Trabajamos con referencias GORILA, marca de origen chileno.'],spec='Tipo, dimensiones, capacidad definida por el equipo técnico y documentación requerida.')]
# Logo as used by source brand generator (official ratio)
def reader(p, logo=False):
 im=Image.open(p).convert('RGBA')
 bg=Image.new('RGB',im.size,'white'); bg.paste(im,mask=im.getchannel('A'))
 bio=BytesIO();bg.save(bio,format='JPEG',quality=93 if logo else 88,optimize=True);bio.seek(0)
 return ImageReader(bio)
LOGO=reader(ASSET/'yakar-logo-web-540.webp',True)
PHOTOS=[reader(ASSET/'r04'/f['img']) for f in FAMILIES]
class Layout:
 def __init__(self,name, size=A4):
  self.w,self.h=size;self.c=canvas.Canvas(str(OUT/name),pagesize=size,pageCompression=1)
  self.c.setTitle('YAKAR | '+name.removeprefix('yakar-').removesuffix('.pdf').replace('-',' ').capitalize());self.c.setAuthor('Yakar Negocios E.I.R.L.')
 def txt(self,s,x,y,w,sz=11,color=INK,bold=False,leading=None):
  p=Paragraph(s,ParagraphStyle('p',fontName='Bold' if bold else 'Regular',fontSize=sz,leading=leading or 1.29*sz,textColor=color,spaceBefore=0,spaceAfter=0))
  _,h=p.wrap(w,self.h);assert y+h<=self.h-10,(s,y,h,self.h);p.drawOn(self.c,x,self.h-y-h);return h
 def rect(self,x,y,w,h,color=PALE):
  self.c.setFillColor(color);self.c.rect(x,self.h-y-h,w,h,fill=1,stroke=0)
 def rule(self,x,y,w):
  self.c.setStrokeColor(RULE);self.c.setLineWidth(.7);self.c.line(x,self.h-y,x+w,self.h-y)
 def logo(self,x,y,w=160):
  a,b=LOGO.getSize();self.c.drawImage(LOGO,x,self.h-y-w*b/a,w,w*b/a)
 def ph(self,i,x,y,w):
  h=w*.75;self.c.drawImage(PHOTOS[i],x,self.h-y-h,w,h);return h
 def link(self,url,x,y,w,h):
  self.c.linkURL(url,(x,self.h-y-h,x+w,self.h-y),relative=0)
 def qr(self,x,y,size=56):
  q=QrCodeWidget(SITE);a,b,c,d=q.getBounds();dr=Drawing(size,size,transform=[size/(c-a),0,0,size/(d-b),0,0]);dr.add(q);renderPDF.draw(dr,self.c,x,self.h-y-size)
 def footer(self,page,m=32):
  self.rule(m,self.h-35,self.w-2*m);self.txt(LEGAL,m,self.h-28,self.w-2*m-25,8,MUTED);self.txt(page,self.w-m-26,self.h-28,30,8,MUTED)
 def contacts(self,x,y,w,h=100,qr=True):
  self.rect(x,y,w,h,NAVY);qrw=80 if qr else 0
  self.txt('Solicita tu cotización',x+14,y+9,w-28-qrw,15,white,True)
  self.txt('Comparte productos, cantidades, destino y fecha requerida.',x+14,y+31,w-28-qrw,10.2,white)
  self.txt(PHONE,x+14,y+56,120,10.2,white,True)
  pw=pdfmetrics.stringWidth(PHONE,'Bold',10.2); ex=x+14+pw+15
  self.txt(MAIL,ex,y+56,w-(ex-x)-qrw-14,10.2,white,True)
  self.link(WA,x+14,y+55,pw,14);self.link('mailto:'+MAIL,ex,y+55,pdfmetrics.stringWidth(MAIL,'Bold',10.2),14)
  self.txt('yakarnegocios.github.io/yakar-web/',x+14,y+74,w-28-qrw,9.5,white);self.link(SITE,x+14,y+73,w-28-qrw,15)
  if qr:
   self.rect(x+w-77,y+10,63,63,white);self.qr(x+w-74,y+13,57);self.txt('Portafolio web',x+w-77,y+77,65,7.8,white)
 def label(self,i):return 'Imagen referencial generada con IA, sin marca.' if i==5 else 'Imagen referencial generada con IA.'
 def page(self):self.c.showPage()
 def save(self):self.c.save()

def brochure():
 l=Layout('yakar-brochure-a4.pdf'); m=32; w=l.w-2*m
 l.logo(m,25,157)
 l.txt('Productos, equipos y suministros<br/>para minería, industria y empresas',m,83,w,24,NAVY,True)
 l.txt('Abastecimiento bajo pedido para tu operación. Cotiza una línea o combina productos en una sola solicitud.',m,152,w,11.7)
 gap=12;cw=(w-2*gap)/3
 for i,f in enumerate(FAMILIES):
  x=m+(i%3)*(cw+gap);y=202+(i//3)*225
  l.ph(i,x,y,cw)
  h=l.txt(f['title'],x,y+cw*.75+9,cw,11.5,NAVY,True,14)
  l.txt(f['short'],x,y+cw*.75+15+h,cw,10.0,INK,False,12.8)
  # exact images; referential caption in shared visible label below the grid
 l.txt('Imágenes referenciales generadas con IA; la imagen de izaje no identifica productos oficiales GORILA.',m,654,w,9,MUTED)
 l.txt('También cotizamos limpieza, higiene institucional, tecnología, oficina, audio y video.',m,677,w,10.5)
 l.contacts(m,695,w,90)
 l.txt(MOTTO,m,790,w,9,NAVY,True);l.footer('1/1');l.save()

def mobile():
 l=Layout('yakar-brochure-movil.pdf',(400,1360)); m=24;w=l.w-2*m
 l.logo(m,22,160);l.txt('Productos, equipos y suministros',m,88,w,25,NAVY,True)
 l.txt('Para minería, industria y empresas. Abastecimiento bajo pedido.',m,158,w,12)
 l.rect(m,205,w,40,NAVY);l.txt('Solicita tu cotización',m+12,215,w-24,14,white,True);l.link(WA,m,205,w,40)
 for i,f in enumerate(FAMILIES):
  y=267+i*145; x=m; iw=136; tx=x+iw+12
  l.ph(i,x,y,iw); h=l.txt(f['title'],tx,y,w-iw-12,12.6,NAVY,True)
  l.txt(f['short'],tx,y+h+8,w-iw-12,11.05,INK,False,14)
  l.rule(m,y+127,w)
 l.txt('Imágenes referenciales generadas con IA; izaje sin productos oficiales GORILA identificados.',m,1138,w,8.8,MUTED)
 l.txt('También cotizamos limpieza, higiene institucional, tecnología, oficina, audio y video.',m,1164,w,11)
 l.txt('Cotiza con tu lista, cantidades y destino.',m,1205,w,14,NAVY,True)
 l.txt(PHONE,m,1230,w,12,NAVY,True);l.link(WA,m,1228,w,16)
 l.txt(MAIL,m,1250,w,11.5);l.link('mailto:'+MAIL,m,1248,w,17)
 l.txt('yakarnegocios.github.io/yakar-web/',m,1272,w,10.5,NAVY);l.link(SITE,m,1270,w,16)
 l.txt(MOTTO,m,1296,w,11,NAVY,True);l.footer('1/1',m);l.save()

def catalog():
 l=Layout('yakar-catalogo-comercial.pdf');m=36;w=l.w-2*m
 l.logo(m,29,175);l.txt('Catálogo comercial',m,104,w,33,NAVY,True)
 l.txt('Productos, equipos y suministros<br/>para minería, industria y empresas.',m,150,w,22,NAVY,True)
 l.txt('Abastecimiento bajo pedido · Selecciona una línea y comparte tu requerimiento.',m,230,w,12)
 # index two columns with photos, navigation internal
 for i,f in enumerate(FAMILIES):
  x=m+(i%2)*((w+14)/2);y=290+(i//2)*132;cw=(w-14)/2;iw=120
  l.ph(i,x,y,iw);l.txt(f['title'],x+iw+11,y+4,cw-iw-11,12,NAVY,True)
  l.txt('Pág. '+str(2+i//2),x+iw+11,y+68,cw-iw-11,9.5,MUTED)
  l.c.linkRect('',f'family{i}',(x,l.h-y-105,x+cw,l.h-y),relative=0,thickness=0)
 l.txt('Imágenes referenciales generadas con IA; izaje sin marca visible.',m,680,w,9,MUTED)
 l.contacts(m,701,w,90)
 l.txt(MOTTO,m,792,w,9,NAVY,True);l.footer('1/4',m);l.page()
 for pair in range(3):
  l.logo(m,26,140);l.txt('Catálogo comercial',l.w-m-180,43,180,13,NAVY,True);l.rule(m,82,w)
  for j in range(2):
   i=pair*2+j;f=FAMILIES[i];y=100+j*270
   l.c.bookmarkPage(f'family{i}');l.c.addOutlineEntry(f['title'],f'family{i}',0,False)
   l.txt(f['title'],m,y,w,19,NAVY,True)
   py=y+38;iw=204;th=l.ph(i,m,py,iw);l.txt(l.label(i),m,py+th+6,iw,8.8,MUTED)
   tx=m+iw+18;tw=w-iw-18;ty=py
   for v in f['examples']:
    h=l.txt('•  '+v,tx,ty,tw,11.5);ty+=h+10
   l.rect(tx,y+179,tw,70,PALE);l.txt('Para cotizar',tx+10,y+187,tw-20,10.2,NAVY,True)
   l.txt(f['spec'],tx+10,y+204,tw-20,10.1,INK,False,12.6)
   if j==0:l.rule(m,y+259,w)
  l.txt('Complementos: papel toalla, detergentes y accesorios de limpieza; tecnología, oficina, audio y video.' if pair==2 else 'Complementos: limpieza e higiene institucional; tecnología y oficina; audio y video.',m,638,w,10.1)
  l.txt('Disponibilidad, precio, plazo, documentación y condiciones de entrega se confirman en cada cotización.',m,660,w,9.8,MUTED)
  l.contacts(m,690,w,95)
  l.txt(MOTTO,m,792,w,9,NAVY,True);l.footer(f'{pair+2}/4',m);l.page()
 l.save()

def letter():
 l=Layout('yakar-carta-presentacion.pdf');m=52;w=l.w-2*m
 l.logo(m,42,183);l.rule(m,106,w)
 l.txt('Carta de presentación comercial',m,133,w,22,NAVY,True)
 l.txt('A las áreas de Compras y Abastecimiento',m,177,w,13,NAVY,True)
 y=226
 paragraphs=[
 'De nuestra consideración:',
 'Nos presentamos como una empresa peruana dedicada al abastecimiento de productos, equipos y suministros bajo pedido para minería, industria y otros sectores.',
 'Nuestro portafolio comprende señalización y visibilidad, uniformes y textil industrial, herramientas y suministros industriales, equipamiento industrial, almacenamiento y logística, e izaje y sujeción con referencias GORILA, de origen chileno. También evaluamos suministros complementarios.',
 'Nos interesa participar en sus próximas solicitudes de cotización y, cuando corresponda, en su evaluación y registro de proveedores. Cada propuesta precisa la referencia ofrecida, disponibilidad, precio, plazo y condiciones de entrega según el requerimiento.',
 'Agradeceremos nos indiquen el canal de requerimientos o los requisitos para su registro de proveedores. Quedamos a disposición para cotizar las próximas necesidades de su operación.'
 ]
 for p in paragraphs:
  h=l.txt(p,m,y,w,11.4,INK,False,15.2);y+=h+13
 l.txt('Atentamente,',m,y+3,w,11.4);y+=39
 l.txt('Equipo Comercial',m,y,w,13,NAVY,True)
 l.txt('Yakar Negocios E.I.R.L.',m,y+20,w,11.4)
 l.txt(MAIL,m,y+42,w,11,NAVY);l.link('mailto:'+MAIL,m,y+41,180,16)
 l.txt(PHONE,m,y+62,w,11,NAVY);l.link(WA,m,y+61,110,16)
 assert y+80<748
 l.rule(m,752,w);l.txt(MOTTO,m,762,w,11,NAVY,True)
 l.txt(SITE,m,784,w,10,NAVY);l.link(SITE,m,783,w,15)
 l.footer('1/1',m);l.save()

if __name__=='__main__':
 brochure();mobile();catalog();letter()

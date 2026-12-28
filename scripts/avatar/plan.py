import json,sys
B={'m0':'726b20eb-54df-43b4-ae38-178f7dfb0ab4','m1':'3bb034c4-5c2b-4f25-ae1f-9e00c12fe3d7','m2':'77a277c3-8ee1-4ace-a93d-69c88db8e96e','f0':'999ba095-0ae3-449d-8abc-f8909ccd3143','f1':'aebcdf75-36b8-46e1-9096-2fea482fcb8c','f2':'dff636fe-100d-401e-82dd-da350a81e910'}
G=lambda w:f"{w} one single vivid chroma green #20C050 with darker green folds and dark green contour lines."
BL=lambda w:f"{w} one single vivid blue #2060F0 with darker blue shading and contour lines."
MG=lambda w:f"{w} one single vivid magenta #E020C0 with darker magenta shading and contour lines."
KEEP="Keep everything else pixel-identical: same person, head, face, skin, hands, legs, pose, size, position, line work and white background."
over="covering the tank top completely"
T={
'camiseta':(f"a plain untucked short-sleeve crew-neck t-shirt {over}, and plain ankle boots",G("The whole t-shirt is"),BL("The whole boots, soles included, are")),
'camisa':(f"an untucked long-sleeve button-up linen shirt with sleeves rolled to the elbow, {over}, and plain low sneakers",G("The whole shirt, buttons included, is"),BL("The whole sneakers, laces and soles included, are")),
'sueter':(f"an untucked long-sleeve knitted crew-neck sweater with visible ribbing, {over}, and plain leather loafers",G("The whole sweater is"),BL("The whole loafers, soles included, are")),
'polo':(f"a plain untucked short-sleeve polo shirt with collar, {over}",G("The whole polo shirt, collar and buttons included, is"),""),
'blazer':(f"an open tailored blazer with sleeves pushed up slightly over a plain crew-neck t-shirt, {over}",G("The whole blazer, lapels and buttons included, is"),BL("The t-shirt under the blazer is")),
'colete':(f"a buttoned tailored waistcoat over a long-sleeve dress shirt with rolled sleeves, and a necktie, {over}",G("The whole waistcoat, buttons included, is"),BL("The whole dress shirt, collar and sleeves included, is")+" "+MG("The necktie is")),
'sommelier':(f"a sommelier uniform: closed dark tailored jacket with long sleeves over a dress shirt, a necktie, and a long bistro apron tied at the waist falling to just below the knees, {over}",G("The whole jacket and the necktie are"),BL("The dress shirt is")+" "+MG("The whole apron, with its waistband, is")),
}
GM=("a formal black-tie tuxedo: jacket, matching full-length trousers, dress shirt, bow tie, and dress shoes, "+over,G("The whole jacket, trousers and shoes are"),BL("The dress shirt is")+" "+MG("The bow tie is"))
GF=("an elegant floor-length sleeveless evening gown with a modest high round neckline, covering the tank top and shorts completely",G("The whole gown is"),"")
VE=("a short-sleeve knee-length A-line dress with a round neckline and defined waist, covering the tank top and shorts completely",G("The whole dress is"),"")
tuck="with the tank top tucked in so the whole waistband is visible"
BT={'jeans':f"full-length straight denim jeans with visible stitching, pockets and slightly rolled cuffs at the ankles, {tuck}",'calca':f"full-length straight chino trousers reaching the ankles, {tuck}",'bermuda':f"knee-length chino bermuda shorts, {tuck}",'saia':f"a flowing midi skirt reaching mid-calf, {tuck}"}
done={'m1-camisa','m2-camisa','m2-calca','m1-calca','hm-curto','hf-ondulado','f2-vestido','xm-barba'}
R=[]
def add(n,b,p): 
    if n not in done: R.append((n,b,p))
for b in B:
    t=dict(T); t['gala']=GM if b[0]=='m' else GF
    if b[0]=='f': t['vestido']=VE
    for k,(w,g,x) in t.items(): add(f'{b}-{k}',b,f"Edit this picture. Dress this adult in {w}. {g} {x} {KEEP}")
    for k,w in BT.items():
        if k=='saia' and b[0]=='m': continue
        add(f'{b}-{k}',b,f"Edit this picture. Replace the shorts with {w}. {G('The whole garment, seams and buttons included, is')} Bare feet stay visible. Keep the tank top, and {KEEP[5:]}")
H={'m':{'raspado':'a very short uniform buzz cut','topete':'a stylish medium-length quiff swept up and back, with short faded sides','ondulado':'medium-length wavy hair to the jaw, pushed back from the face','cachos':'short curly hair with defined curls on top and shorter sides','black':'a full rounded medium afro','coque':'long hair pulled back into a neat bun at the crown','lado':'a classic side-parted short haircut, neatly combed'},
'f':{'liso':'long straight hair past the shoulders with a centre part, falling in front of both shoulders','chanel':'a sleek chin-length bob with a soft side part','cachos':'shoulder-length voluminous curly hair with defined curls','black':'a full rounded large afro','coque':'hair pulled up into an elegant high bun with a few loose strands','rabo':'hair pulled back in a high ponytail, with the tail visible falling behind one shoulder','pixie':'a modern short pixie cut with a side-swept fringe','trancas':'long box braids falling in front of both shoulders'}}
for s in H:
    for k,w in H[s].items(): add(f'h{s}-{k}',s+'1',f"Edit this picture. Give this adult {w}, drawn with painted strands. All the hair is one single vivid chroma green #20C050 with darker and lighter green strands and dark green contour lines. Eyebrows stay as they are. Keep everything else pixel-identical: same person, face, ears, skin, clothes, pose, size, position and white background.")
F={'m':{'2':'Black African-Brazilian features: broader nose, fuller lips, almond dark brown eyes, thick eyebrows','3':'East Asian features: monolid dark eyes, straight eyebrows, softer nose, gentle smile','4':'about 60 years old: gentle wrinkles around the eyes and mouth, forehead lines, greying eyebrows, warm smile','5':'light green eyes, freckles across nose and cheeks, light brown eyebrows, narrower nose','6':'a big happy open smile showing teeth, lively brown eyes with smile lines, bushy eyebrows'},
'f':{'2':'Black African-Brazilian features: broader nose, fuller lips, almond dark brown eyes, defined eyebrows','3':'East Asian features: monolid dark eyes, straight soft eyebrows, softer nose, gentle smile','4':'about 60 years old: gentle wrinkles around the eyes and mouth, light forehead lines, greying eyebrows, warm smile','5':'light green eyes, freckles across nose and cheeks, light brown eyebrows, narrower nose','6':'a big happy open smile showing teeth, lively brown eyes with smile lines, fuller eyebrows'}}
for s in F:
    for k,w in F[s].items(): add(f'r{s}-{k}',s+'1',f"Edit this picture. Change only the facial features inside the face to a different adult person: {w}. The eyes, nose and mouth stay at the same height and scale. Keep the exact same light beige skin colour, and keep everything else pixel-identical: bald head outline, jaw outline, ears, neck, body, clothes, pose, size, position, line work and white background.")
bd="Edit this picture. Give him {}. All the facial hair is one single vivid chroma green #20C050 with darker green strands and dark green contour. Keep everything else pixel-identical: same man, bald head, eyes, eyebrows, nose, lips, ears, skin, clothes, pose, size, position and white background."
add('xm-bigode','m1',bd.format('a neat moustache only, no beard')); add('xm-cavanhaque','m1',bd.format('a neat goatee with moustache, cheeks clean-shaven')); add('xm2-barba','m2',bd.format('a short neatly trimmed full beard with moustache'))
gl="Edit this picture. Put {} on this adult's face, resting on the nose. The whole frame is one single vivid chroma green #20C050 with dark green contour. {} Keep everything else pixel-identical: same person, bald head, face, skin, ears, clothes, pose, size, position and white background."
hat="Edit this picture. Put {} on this adult's bald head, worn straight, at natural size, brim above the eyebrows, facing the viewer. The whole hat is one single vivid chroma green #20C050 with darker green shading and dark green contour lines. {} Keep everything else pixel-identical: same person, face, eyebrows, ears, skin, clothes, pose, size, position and white background."
for s in 'mf':
    cl='The lenses are fully clear, with the eyes unchanged behind them, no reflections.'
    add(f'o{s}-redondo',s+'1',gl.format('thin round metal-frame glasses',cl)); add(f'o{s}-quadrado',s+'1',gl.format('thick rectangular acetate-frame glasses',cl)); add(f'o{s}-sol',s+'1',gl.format('classic sunglasses','The lenses are fully opaque vivid blue #2060F0.'))
    add(f'c{s}-bone',s+'1',hat.format('a plain baseball cap','')); add(f'c{s}-palha',s+'1',hat.format('a wide-brim straw vineyard hat','The hat band is one single vivid blue #2060F0.')); add(f'c{s}-boina',s+'1',hat.format('a flat wool newsboy cap',''))
ea="Edit this picture. Add {} to both earlobes. The earrings are one single vivid chroma green #20C050 with dark green contour. Keep everything else pixel-identical."
add('bf-argola','f1',ea.format('medium hoop earrings')); add('bf-gota','f1',ea.format('small drop earrings'))
json.dump([r[0] for r in R],open('names.json','w'))
for i in range(0,len(R),12):
    json.dump({'requests':[{'index':i+j,'params':{'model':'auto','use_case':'edit','aspect_ratio':'9:16','resolution':'2k','medias':[{'value':B[b],'role':'image_references'}],'prompt':p}} for j,(n,b,p) in enumerate(R[i:i+12])]},open(f'q{i//12}.json','w'))
print(len(R),(len(R)+11)//12)

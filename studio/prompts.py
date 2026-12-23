# 그림 지시문. 화풍은 STYLE 한곳에서 정하고, 인물·병종·배경은 내용만 적는다.
# 특정 작가나 게임의 화풍을 이름으로 부르지 않는다.
STYLE = "Highly detailed semi-realistic digital painting for a premium historical strategy game set in ancient China, late Han dynasty, painterly brushwork, dramatic cinematic rim lighting, rich muted colors, authentic Han dynasty costume and lamellar armor, no text, no watermark"
NAT = {'wu': 'deep crimson red', 'wei': 'deep royal blue', 'shu': 'deep forest green', 'etc': 'earthy brown and ochre'}
BG = {'wu': 'dark smoky crimson background with faint embers', 'wei': 'dark smoky blue background', 'shu': 'dark smoky green background', 'etc': 'dark smoky umber brown background with dust'}
FACE = {  # 이름: (나라, 묘사)
 'sunjian': ('wu', 'a rugged heroic Chinese general aged 36, thick short black beard, fierce confident eyes, wearing a vivid red cloth headscarf tied tightly around his head, dark iron lamellar armor with crimson cloth'),
 'sunce0': ('wu', 'a handsome fiery Chinese youth aged 17, no beard, black hair tied in a high topknot with a leather cord, bright determined eyes, simple brown leather armor with crimson cloth'),
 'sunce': ('wu', 'a strikingly handsome bold young Chinese warlord aged 21, clean shaven, confident slight smile, wearing a vivid red cloth headscarf tied around his head with loose black hair behind, ornate dark lamellar armor with crimson cape'),
 'zhouyu': ('wu', 'an elegant handsome young Chinese strategist aged 21, clean shaven, refined calm intelligent eyes, long black hair, small jade and gold hair crown, white and crimson silk robe over light armor'),
 'chengpu': ('wu', 'a dignified veteran Chinese general aged 55, long grey beard, weathered face, iron helmet with crimson plume, heavy lamellar armor with crimson cloth'),
 'huanggai': ('wu', 'a tough stocky veteran Chinese general aged 50, bushy grey beard, bronze tanned weathered skin, grey hair in a topknot, battle scars, dark armor with crimson sash'),
 'zumao': ('wu', 'a loyal lean Chinese officer aged 35, thin moustache and small goatee, brown hair in a topknot, worried honest eyes, leather armor with crimson cloth'),
 'jiangqin': ('wu', 'a roguish Chinese river pirate turned officer aged 28, short stubble, tanned skin, red bandana, sly grin, open crimson vest over leather armor'),
 'zhoutai': ('wu', 'a grim muscular Chinese bodyguard aged 28, many scars across his face, tanned skin, short stubble, black topknot, silent intense stare, crimson cloth and leather armor'),
 'taishici': ('etc', 'a noble brave Chinese warrior aged 29, neat moustache, sharp honest eyes, iron helmet with brown plume, two short halberds strapped on his back, brown lamellar armor'),
 'sunquan': ('wu', 'a noble Chinese youth aged 14, clean shaven, unusual green eyes, reddish brown hair with a small gold crown, crimson silk robe, thoughtful expression'),
 'huanjie': ('etc', 'a gentle sincere Chinese scholar official aged 35, thin goatee, black scholar hat, plain brown robe, sorrowful expression'),
 'yuanshu': ('etc', 'an arrogant wealthy Chinese warlord aged 40, thin curled moustache, heavy lidded greedy eyes, tall gold crown, luxurious ochre and gold robe'),
 'huzhen': ('etc', 'a hot tempered arrogant Chinese general aged 40, thick moustache, furrowed angry brows, iron helmet with brown plume, brown lamellar armor with fur'),
 'huaxiong': ('etc', 'a huge brutal Chinese warrior aged 38, thick black full beard, dark tanned skin, savage glare, black iron helmet with two horns, dark heavy armor with fur'),
 'lubu': ('etc', 'an extremely handsome proud peerless Chinese warrior aged 32, clean shaven, cold arrogant eyes, golden headpiece with two very long pheasant tail feathers, ornate golden and black armor'),
 'huangzu': ('etc', 'a cunning old Chinese general aged 55, grey goatee, narrow scheming eyes, iron helmet with brown plume, brown armor'),
 'lugong': ('etc', 'a cold Chinese ambush archer captain aged 33, moustache, dark brown headband, hooded brown cloak, bow over shoulder, shadowed face'),
 'zhangying': ('etc', 'a burly Chinese river fort commander aged 40, full brown beard, tanned skin, brown bandana, leather and brown lamellar armor'),
 'fanneng': ('etc', 'a massive bald Chinese brawler general aged 38, thick black full beard, tanned skin, furious expression, brown armor with exposed muscular shoulder'),
 'yumi': ('etc', 'an aggressive wiry Chinese officer aged 32, moustache, black topknot, sharp cheekbones, brown lamellar armor, snarling'),
 'liuyao': ('etc', 'a refined hesitant Chinese governor aged 39, long neat dark beard, official black hat with gold ornament, dignified brown silk robe, uneasy look'),
 'xueli': ('etc', 'a stern Chinese garrison commander aged 42, short goatee, iron helmet with brown plume, plain brown lamellar armor, tired eyes'),
 'soldier': ('etc', 'a common Chinese foot soldier aged 25, light stubble, simple brown cloth cap, plain brown leather armor'),
 'wusoldier': ('wu', 'a common young Chinese foot soldier aged 22, vivid red cloth headscarf, simple leather lamellar armor over crimson tunic'),
}
def face(k):
    n, d = FACE[k]
    return f"Character portrait bust of {d}. Three-quarter view, head and shoulders centered, face clearly visible, looking slightly to the right. {BG[n]}. {STYLE}."

// Verified short names, keyed by the original KMA code and Korean label.
// No automatic transliteration or inference from a similar district name.
const rows=[
 ['11000','서울특별시','Seoul','ソウル'],
 ['26000','부산광역시','Busan','釜山'],
 ['27000','대구광역시','Daegu','大邱'],
 ['28000','인천광역시','Incheon','仁川'],
 ['30000','대전광역시','Daejeon','大田'],
 ['31000','울산광역시','Ulsan','蔚山'],
 ['36000','세종특별자치시','Sejong','世宗'],
 ['41000','경기도','Gyeonggi-do','京畿道'],
 ['43000','충청북도','Chungcheongbuk-do','忠清北道'],
 ['44000','충청남도','Chungcheongnam-do','忠清南道'],
 ['47000','경상북도','Gyeongsangbuk-do','慶尚北道'],
 ['48000','경상남도','Gyeongsangnam-do','慶尚南道'],
 ['50000','제주특별자치도','Jeju','済州'],
 ['51000','강원특별자치도','Gangwon','江原特別自治道'],
 ['52000','전북특별자치도','Jeonbuk','全北特別自治道'],
 ['11110','종로구','Jongno-gu','鍾路区'],
 ['11140','중구','Jung-gu','中区'],
 ['11170','용산구','Yongsan-gu','龍山区'],
 ['11200','성동구','Seongdong-gu','城東区'],
 ['11215','광진구','Gwangjin-gu','広津区'],
 ['11230','동대문구','Dongdaemun-gu','東大門区'],
 ['11260','중랑구','Jungnang-gu','中浪区'],
 ['11290','성북구','Seongbuk-gu','城北区'],
 ['11305','강북구','Gangbuk-gu','江北区'],
 ['11320','도봉구','Dobong-gu','道峰区'],
 ['11350','노원구','Nowon-gu','蘆原区'],
 ['11380','은평구','Eunpyeong-gu','恩平区'],
 ['11410','서대문구','Seodaemun-gu','西大門区'],
 ['11440','마포구','Mapo-gu','麻浦区'],
 ['11470','양천구','Yangcheon-gu','陽川区'],
 ['11500','강서구','Gangseo-gu','江西区'],
 ['11530','구로구','Guro-gu','九老区'],
 ['11545','금천구','Geumcheon-gu','衿川区'],
 ['11560','영등포구','Yeongdeungpo-gu','永登浦区'],
 ['11590','동작구','Dongjak-gu','銅雀区'],
 ['11620','관악구','Gwanak-gu','冠岳区'],
 ['11650','서초구','Seocho-gu','瑞草区'],
 ['11680','강남구','Gangnam-gu','江南区'],
 ['11710','송파구','Songpa-gu','松坡区'],
 ['11740','강동구','Gangdong-gu','江東区'],
 ['43111','청주시상당구','Sangdang-gu',null,'Cheongju-si','清州'],
 ['43112','청주시서원구','Seowon-gu',null,'Cheongju-si','清州']
];
const names=new Map(rows.map(([code,ko,en,ja,cityEn,cityJa])=>[code+'00000',{ko,en,ja,cityEn,cityJa}]));
const exact=(code,label)=>{
 const hit=names.get(code);return hit?.ko===label?hit:null;
};
export function koreanNodeNames(row){
 const local=row.town||row.district||row.province;
 const hit=exact(row.code,local);
 if(!hit)return {local,ko:local};
 const out={local,ko:local};
 if(hit.en)out.en=hit.cityEn?hit.cityEn+' '+hit.en:hit.en;
 if(hit.ja)out.ja=hit.cityJa?hit.cityJa+' '+hit.ja:hit.ja;
 return out;
}
export function koreanLocalizedParts(row,lang,base){
 if(lang==='ko'||!/^\d{10}$/.test(row.code??''))return base;
 const province=exact(row.code.slice(0,2)+'00000000',row.province);
 const district=exact(row.code.slice(0,5)+'00000',row.district);
 const provinceName=province?.[lang]||base.province;
 const city=district?.[lang==='en'?'cityEn':'cityJa']||base.city;
 const area=district?.[lang]||base.leaf;
 const districtName=district?.[lang]?(district.cityEn?(city+' '+district[lang]):district[lang]):row.district;
 if(row.town)return {...base,province:provinceName,city:district?.cityEn?city:(districtName||base.city),parent:districtName||provinceName};
 if(!row.district)return {...base,province:provinceName,leaf:provinceName,parent:provinceName};
 const composite=/^(.+?시)\s*(.+구)$/u.test(row.district);
 return {province:provinceName,city:composite?city:(district?.[lang]||base.city),
  leaf:area,parent:composite?city:provinceName};
}

import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {selectCityLayers,cityLayerFiles} from '../src/city-layers.js';
import {composeLayeredCity} from '../src/city-layer-renderer.js';
const out=process.argv[2]??'dist/stage6-visual';await mkdir(out,{recursive:true});
for(const [name,latitude,month,code,kind,day] of [['winter-day',37,12,0,0,true],['summer-night',37,7,0,0,false],['winter-overcast',37,12,3,2,true],['winter-rain',37,12,61,5,true],['winter-snow',37,12,71,6,true]]){
 const weather={day,code};const date=new Date(Date.UTC(2026,month-1,15,12));const options={lat:latitude,animated:false};const selection=selectCityLayers({weather,kind,latitude,localDate:date});if(selection.mode!=='layered')throw Error(name);
 const assets=Object.fromEntries(await Promise.all([selection.sky,selection.landscape].map(async key=>[key,'data:image/webp;base64,'+(await readFile(cityLayerFiles[key])).toString('base64')])));
 const base={selection,assets,weather,options,date};
 const wrap=body=>`<svg xmlns="http://www.w3.org/2000/svg" width="440" height="248" viewBox="0 0 440 248">${body}</svg>`;
 for(const [mode,extra] of [['base',{}],['behind',{celestial:'<rect width="440" height="248" fill="#ff00ff"/>'}],['front',{foreground:'<rect width="440" height="248" fill="#ff00ff"/>'}]])await writeFile(`${out}/${name}-${mode}.svg`,wrap(composeLayeredCity({...base,...extra})));
 await writeFile(`${out}/${name}-landscape.webp`,await readFile(cityLayerFiles[selection.landscape]));
}

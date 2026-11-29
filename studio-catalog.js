'use strict';

const StudioCatalog = {
  papers: {
    window: {name:'蓝夜山村',title:'窗边的一盏灯',image:'assets/paper-window.webp',composition:[['sticker-moon',.75,.23,.23,-9],['sticker-cottage',.53,.66,.27,2],['sticker-star',.36,.24,.12,-12],['sticker-lantern',.27,.61,.13,-8]]},
    river: {name:'青水纸船',title:'小船要去哪里',image:'assets/paper-river.webp',composition:[['sticker-bridge',.29,.47,.31,0],['sticker-boat',.59,.62,.27,-6],['sticker-fish',.67,.77,.16,12],['sticker-reeds',.83,.68,.22,0]]},
    garden: {name:'春日花圃',title:'春天冒出头',image:'assets/paper-garden.webp',composition:[['sticker-pot',.46,.70,.23,0],['sticker-sprout',.46,.47,.22,0],['sticker-can',.70,.69,.21,-12],['sticker-butterfly',.72,.34,.16,16]]},
    plain: {name:'桑皮素笺',title:'我的新画',image:'assets/paper-plain.webp',composition:[['sticker-envelope',.54,.60,.29,-12],['sticker-leaf',.35,.36,.21,-34],['sticker-flower',.71,.40,.21,24],['sticker-star',.63,.23,.12,0]]},
  },
  groups: [
    ['山村夜色', [['window','暖窗'],['lantern','灯笼'],['star','金色星星'],['moon','月牙'],['cottage','小屋'],['envelope','信封'],['pine','松树'],['leaf','红叶'],['lamp','台灯']]],
    ['溪畔趣事', [['boat','纸船'],['fish','小鱼'],['persimmon','柿子'],['bridge','石拱桥'],['ripple','水波'],['reeds','芦苇'],['squirrel','松鼠'],['pinwheel','纸风车'],['scarf','围巾']]],
    ['小小春天', [['sprout','嫩芽'],['pot','花盆'],['flower','黄花'],['can','洒水壶'],['ladybug','瓢虫'],['cloud','白云'],['butterfly','蝴蝶'],['mushroom','蘑菇'],['peas','豌豆']]],
  ],
};
StudioCatalog.stickers = Object.fromEntries(StudioCatalog.groups.flatMap(([category,items]) => items.map(([key,label]) => {
  const id='sticker-'+key;
  return [id,{label,category,image:'assets/'+id+'.webp'}];
})));
StudioCatalog.prompts = {
  window:'用一盏灯和两颗星星，画出今晚谁给谁留了灯。',
  river:'让纸船穿过桥。它会在河湾遇见谁？',
  garden:'先种一株嫩芽，再贴一位来做客的小邻居。',
  plain:'挑三样东西，编一个只有你知道的故事。',
};
const embeddedStudioMedia = null;
function studioAsset(path) {return embeddedStudioMedia?.[path] || path;}

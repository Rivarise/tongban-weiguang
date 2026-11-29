'use strict';

const StudioExamples = [
  {
    id:'lit-letter',title:'给远方的一封灯光信',paper:'window',route:'lantern',
    prompt:'让信穿过山谷，替两户人家说一句晚安。',
    recipe:['选出两处要亮灯的地方。在较远的位置，把小屋或窗户缩小一点。','在两处灯之间摆一串星星。试试让它们从大到小，绕开山脊。','换一枚你喜欢的贴纸，放进信封附近。用一句话告诉家人，它为什么要去远方。'],
    layers:[
      ['moon',.785,.185,.15,-20],['pine',.72,.746,.115,5],['cottage',.765,.704,.225,-3],
      ['window',.33,.61,.11,4],['star',.37,.43,.076,-16],['star',.454,.38,.052,10],
      ['star',.565,.395,.044,25],['star',.642,.462,.051,-5],['envelope',.524,.526,.152,-13],
    ],
  },
  {
    id:'boat-bend',title:'纸船过桥了',paper:'river',route:'bench',
    prompt:'给朋友留个位置，再决定纸船会在哪儿停。',
    recipe:['先在河弯上放一座桥。拖动纸船，找一个像是能从桥下经过的位置。','加一个乘客和一条小鱼。调调大小，让近处的东西更大，远处的更小。','轮流给画讲一句话。一个人说纸船看见了什么，另一个人接它会怎么办。'],
    layers:[
      ['reeds',.142,.705,.18,0],['bridge',.698,.47,.23,-2],['ripple',.582,.707,.235,3],
      ['fish',.715,.756,.115,12],['boat',.435,.668,.248,-8],['persimmon',.377,.2,.161,-12],
      ['squirrel',.231,.778,.123,-8],['cloud',.8,.2,.17,0],
    ],
  },
  {
    id:'garden-watch',title:'春天的花盆观察记',paper:'garden',route:'field',
    prompt:'先给小芽找个家，再迎接两位小客人。',
    recipe:['把花盆放在方便观察的地方。用「上移」把花盆移到嫩芽前面，试试挡住嫩芽的根。','找两个邻居放在花盆旁。给它们安排不同大小和方向。','另存一幅做「第二天」。只改动一处，再让家人猜你的画哪里变了。'],
    layers:[
      ['cloud',.68,.18,.18,-4],['sprout',.475,.52,.215,2],['pot',.475,.73,.187,0],
      ['can',.655,.749,.15,-14],['flower',.276,.71,.151,-8],['butterfly',.692,.34,.143,20],
      ['ladybug',.58,.59,.06,24],['mushroom',.771,.782,.10,4],['peas',.22,.836,.13,-16],
    ],
  },
];

function exampleArtwork(entry) {
  return {
    title:entry.title,paper:entry.paper,paperStyle:'illustrated',strokes:[],
    stickers:entry.layers.map(([asset,x,y,size,angle])=>({id:'sticker-'+asset,x,y,size,angle,mirror:false})),
  };
}

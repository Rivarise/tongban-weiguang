'use strict';

const JourneyCatalog = {
  lantern:{
    name:'给远方一盏灯',age:'4–6 岁',intro:'听一个想念的故事，把晚安画给一个人。',
    art:'assets/route-lantern.webp',
    steps:[
      {id:'read',kind:'read',book:'night',page:5,title:'读一封画出来的信',text:'读折信的那一页。小禾为什么想让画里的窗露在外面？',action:'去读第 6 页',done:'已读并分享'},
      {id:'draw',kind:'draw',paper:'window',title:'画两扇亮着的窗',text:'给近处和远处各留一扇窗。再选一样会想起对方的东西贴进去。',action:'去画两扇窗',done:'已完成拼贴'},
      {id:'lesson',kind:'lesson',lesson:'postcards',title:'把画留到明天',text:'和大人一起选一个地方存放这幅画。下一次共读，从画上的一个细节接着聊。',action:'打开活动卡',done:'已一起挑好地方'},
    ],
  },
  field:{
    name:'去田野找答案',age:'4–6 岁',intro:'借一只风车和一株小芽，练习观察。',
    art:'assets/route-field.webp',
    steps:[
      {id:'read',kind:'read',book:'wind',page:2,title:'找一件被风吹动的东西',text:'看蓝手帕怎么动。在窗边或门口找一处可以比较的变化。',action:'去读第 3 页',done:'已找到风的线索'},
      {id:'seed',kind:'read',book:'seed',page:3,title:'猜猜小芽明天长什么样',text:'看第一片绿叶，再猜明天哪里会变。可以把猜想画出来。',action:'去读小芽出土',done:'已说出一个猜想'},
      {id:'draw',kind:'draw',paper:'garden',title:'布置一个小花圃',text:'把叶子、虫子或花盆放进画里，给最想多看几天的东西留个位置。',action:'去搭小花圃',done:'已完成小花圃'},
      {id:'lesson',kind:'lesson',lesson:'seed',title:'隔天回来比较',text:'隔一天再画一次。和孩子找一个变了的地方，也找一个没有变的地方。',action:'打开观察活动卡',done:'已比较两次观察'},
    ],
  },
  bench:{
    name:'给朋友留个位置',age:'3–6 岁',intro:'从一张长凳开始，两个人接着讲。',
    art:'assets/route-bench.webp',
    steps:[
      {id:'read',kind:'read',book:'bench',page:1,title:'读小禾怎样开口',text:'两个人轮流说一句能邀请别人加入的话。也可以先用动作给朋友留一个位置。',action:'去读第 2 页',done:'已练习邀请'},
      {id:'draw',kind:'draw',paper:'river',title:'给纸船加一个乘客',text:'选一个纸船贴上去，再选一个乘客。告诉同伴他们准备去哪里。',action:'去做纸船拼贴',done:'已选好乘客'},
      {id:'lesson',kind:'lesson',lesson:'bench',title:'把下一句交给朋友',text:'一个人起头，另一个人接下去。也可以请同伴用声音或动作回答。',action:'打开接龙活动卡',done:'已一起讲过故事'},
    ],
  },
};

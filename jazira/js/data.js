// All rules and words of the game in one place.
export const HOUR=30; // seconds of play in one island hour
export const ITEMS={
 // خامات
 stick:{n:'عصا',max:64,d:'مقبض لكل أداة، وتصلح حطبًا.',fuel:.5},
 stone:{n:'حجر',max:64,d:'من الأرض أو بالمعول من الصخور.'},
 fiber:{n:'ألياف',max:64,d:'من السرخس والقصب والشجيرات. كل ثلاث تصير حبلًا.',fuel:.2},
 rope:{n:'حبل',max:32,d:'يربط الرأس بالمقبض.'},
 leaf:{n:'سعف',max:64,d:'من النخل. للأسقف والفراش.',fuel:.25},
 log:{n:'جذع',max:64,d:'من الأشجار. يصير ألواحًا أو فحمًا في الفرن.',fuel:2},
 plank:{n:'ألواح',max:64,d:'أساس الصناعة. أربعة من كل جذع.',fuel:1},
 sand:{n:'رمل',max:64,d:'احفره من الشاطئ. يصير زجاجًا في الفرن.'},
 clay:{n:'طين',max:64,d:'احفره حول البركة والنهر. يصير طوبًا.'},
 coal:{n:'فحم',max:64,d:'أفضل وقود، وللشعلات.',fuel:8},
 ironore:{n:'خام حديد',max:64,d:'اصهره في الفرن.'},
 goldore:{n:'خام ذهب',max:64,d:'اصهره في الفرن.'},
 crystal:{n:'بلور أزرق',max:64,d:'أندر معدن في الجزيرة. حول القمة والشلال.'},
 iron:{n:'سبيكة حديد',max:64,d:'للأدوات الحديدية والدرع.'},
 gold:{n:'سبيكة ذهب',max:64,d:'للبوصلة والساعة.'},
 brick:{n:'طوب',max:64,d:'كل أربع طوبات تصير مكعبين.'},
 cloth:{n:'قماش',max:16,d:'من صناديق السفينة. نادر، لا تضيّعه.'},
 hide:{n:'فروة',max:8,d:'فروة الفهد الأسود.'},
 // أكل وماء
 coconut:{n:'جوزة هند',max:16,d:'أكل وماء.',use:'اكسرها واشرب',food:9,water:20,snd:'chop'},
 banana:{n:'موز',max:16,d:'خفيف وسريع.',use:'كُل',food:10,water:4},
 berry:{n:'توت بري',max:32,d:'حبات قليلة تسد الجوع.',use:'كُل',food:4,water:3},
 aloe:{n:'ألوفيرا',max:16,d:'تهدّئ الجروح وتدخل في الضمادة.',use:'ادهن الجرح',hp:5},
 fish:{n:'سمكة نيّة',max:16,d:'اشوها قبل ما تأكلها.',use:'كُلها نيّة',food:9,water:2,sick:.55},
 fishc:{n:'سمكة مشوية',max:16,d:'وجبة كاملة.',use:'كُل',food:36,water:2,warm:4},
 crab:{n:'سلطعون نيّ',max:16,d:'اشوه قبل ما تأكله.',use:'كُله نيًّا',food:7,sick:.6},
 crabc:{n:'سلطعون مشوي',max:16,d:'لحم طيّب.',use:'كُل',food:24,warm:3},
 bottle:{n:'قارورة فارغة',max:8,d:'عبّها من البركة أو من مجمع المطر.'},
 bottles:{n:'ماء بركة',max:8,d:'مو نظيف. اغله على النار.',use:'اشرب بدون غلي',water:38,sick:.45,back:'bottle'},
 bottlec:{n:'ماء نقي',max:8,d:'آمن للشرب.',use:'اشرب',water:42,back:'bottle'},
 bandage:{n:'ضمادة',max:16,d:'توقف النزيف وترجع الصحة.',use:'ضمّد',hp:22,heal:1},
 // أدوات
 axe1:{n:'فأس خشبي',max:1,tool:'axe',tier:1,dur:60,sp:1,dmg:11,reach:2.9,cd:.6,d:'يقطع الأشجار أسرع من اليد.'},
 pick1:{n:'معول خشبي',max:1,tool:'pick',tier:1,dur:60,sp:1,dmg:8,reach:2.9,cd:.6,d:'يكسر الحجر والفحم.'},
 spear1:{n:'رمح خشبي',max:1,tool:'spear',tier:1,dur:45,sp:1,dmg:16,reach:3.6,cd:.75,d:'للصيد وللدفاع وقت الشدة.'},
 axe2:{n:'فأس حجري',max:1,tool:'axe',tier:2,dur:130,sp:1.7,dmg:15,reach:2.9,cd:.6,d:'أقوى من الخشبي ويعيش أكثر.'},
 pick2:{n:'معول حجري',max:1,tool:'pick',tier:2,dur:130,sp:1.7,dmg:11,reach:2.9,cd:.6,d:'يكسر خام الحديد.'},
 spear2:{n:'رمح حجري',max:1,tool:'spear',tier:2,dur:80,sp:1,dmg:25,reach:3.6,cd:.75,d:'يصيد السمك ويوجع الفهد.'},
 axe3:{n:'فأس حديدي',max:1,tool:'axe',tier:3,dur:320,sp:2.8,dmg:20,reach:2.9,cd:.6,d:'يقطع الشجرة بضربات قليلة.'},
 pick3:{n:'معول حديدي',max:1,tool:'pick',tier:3,dur:320,sp:2.8,dmg:15,reach:2.9,cd:.6,d:'يكسر الذهب والبلور.'},
 spear3:{n:'رمح حديدي',max:1,tool:'spear',tier:3,dur:200,sp:1,dmg:38,reach:3.6,cd:.75,d:'ضربتين أو ثلاث وينسحب الفهد.'},
 axe4:{n:'فأس بلوري',max:1,tool:'axe',tier:4,dur:900,sp:4.3,dmg:27,reach:2.9,cd:.6,d:'أسرع فأس في الجزيرة.'},
 pick4:{n:'معول بلوري',max:1,tool:'pick',tier:4,dur:900,sp:4.3,dmg:20,reach:2.9,cd:.6,d:'يكسر كل شيء بسرعة.'},
 spear4:{n:'رمح بلوري',max:1,tool:'spear',tier:4,dur:520,sp:1,dmg:56,reach:3.6,cd:.75,d:'أقوى سلاح في الجزيرة.'},
 shov:{n:'مجرفة',max:1,tool:'shov',tier:2,dur:180,sp:2.6,dmg:7,reach:2.9,cd:.55,d:'تحفر الرمل والتراب والطين بسرعة.'},
 torch:{n:'شعلة',max:32,tool:'torch',put:'torchst',d:'امسكها تنوّر دربك وتخوّف الفهد، أو ثبّتها في الأرض.',dur:120},
 cloak:{n:'عباءة فرو',max:1,d:'تدفيك طول ما هي معك.'},
 vest:{n:'درع حديد',max:1,d:'يخفف العضات والضربات طول ما هو معك.'},
 compass:{n:'بوصلة',max:1,d:'تبيّن الاتجاهات والأماكن المهمة فوق.'},
 watch:{n:'ساعة',max:1,d:'الوقت بالضبط، وكم باقي على مرور السفينة.'},
 flare:{n:'مسدس إشارة',max:1,tool:'flare',d:'طلقة وحدة. لا تضيّعها إلا لما تشوف السفينة.'},
 // مكعبات البناء
 b_wood:{n:'مكعب خشب',max:64,blk:'wood',hard:1.6,by:'axe',d:'للجدران والأرضيات والأسقف.',fuel:1},
 b_log:{n:'مكعب جذوع',max:64,blk:'log',hard:2.2,by:'axe',d:'للأعمدة والأساس.',fuel:2},
 b_stone:{n:'مكعب حجر',max:64,blk:'stone',hard:3.4,by:'pick',d:'قوي وما يحترق.'},
 b_brick:{n:'مكعب طوب',max:64,blk:'brick',hard:4,by:'pick',d:'أجمل جدار ممكن تبنيه.'},
 b_thatch:{n:'مكعب سعف',max:64,blk:'thatch',hard:.7,d:'سقف خفيف ورخيص.',fuel:.5},
 b_glass:{n:'مكعب زجاج',max:64,blk:'glass',hard:.6,d:'يدخل النور ويمنع المطر.'},
 b_stair:{n:'درج خشب',max:64,blk:'stair',hard:1.4,by:'axe',d:'تطلع عليه بدون قفز.',fuel:.5},
 // أشياء تنحط
 bench:{n:'طاولة عمل',max:8,put:'bench',d:'تفتح لك شبكة صناعة أكبر: الأدوات والمكعبات.'},
 furnace:{n:'فرن صهر',max:8,put:'furnace',d:'يصهر الخام ويطبخ ويسوي الزجاج والطوب.'},
 fire:{n:'موقد',max:8,put:'fire',d:'طبخ وغلي ماء ودفا. والفهد يخاف منه.'},
 chest:{n:'صندوق',max:8,put:'chest',d:'يخزّن أغراضك.'},
 bed:{n:'فراش',max:4,put:'bed',d:'نم فيه تحت سقف وترجع له إذا متّ.'},
 door:{n:'باب',max:8,put:'gate',d:'فتحة عرضها مكعب وارتفاعها مكعبين.'},
 lean:{n:'مأوى سعف',max:4,put:'lean',d:'مأوى سريع لأول ليلة. تقدر تنام فيه.'},
 rain:{n:'مجمع مطر',max:4,put:'rain',d:'ماء نظيف كل ما أمطرت.'},
 trap:{n:'قفص سمك',max:4,put:'trap',water:1,d:'حطّه في ماء ضحل ويصيد لك.'},
 spikes:{n:'حاجز أوتاد',max:16,put:'spikes',d:'يوقف الفهد ويجرحه.'},
 signal:{n:'نار الإشارة',max:1,put:'signal',goal:1,d:'تنبني على قمة الجبل. ولّعها والسفينة تمر.'},
 raft:{n:'طوف',max:1,put:'raft',goal:1,d:'حطّه على طرف الماء وجهّزه للرحيل.'},
};
// t: يحتاج طاولة العمل
const R=(id,n,need,t=0,c='tool')=>({id,n,need,t,c});
const tier=(k,m)=>[['plank',1],['stone',2],['iron',3],['crystal',4]].map(([mat,i])=>R(k+i,1,{[mat]:m,stick:2,rope:1},1));
export const CATS={base:'أساسيات',tool:'أدوات',build:'بناء',camp:'المخيم',way:'النجاة'};
export const CRAFT=[
 R('plank',4,{log:1},0,'base'),R('stick',4,{plank:2},0,'base'),R('rope',1,{fiber:3},0,'base'),R('bench',1,{plank:4,stick:2},0,'base'),R('torch',2,{stick:2,fiber:3},0,'base'),R('torch',4,{stick:1,coal:1},0,'base'),R('bandage',1,{aloe:1,fiber:2},0,'base'),R('bottle',2,{b_glass:1},0,'base'),
 ...tier('axe',3),...tier('pick',4),...tier('spear',2),R('shov',1,{stone:2,stick:2,rope:1},1),
 R('b_wood',4,{plank:4},1,'build'),R('b_log',2,{log:2},1,'build'),R('b_stone',4,{stone:5},1,'build'),R('b_brick',2,{brick:4},1,'build'),R('b_thatch',4,{leaf:6,stick:1},1,'build'),R('b_stair',4,{plank:5},1,'build'),R('door',1,{plank:6,rope:1},1,'build'),R('spikes',1,{stick:6,rope:1},1,'build'),
 R('fire',1,{stone:5,stick:4},0,'camp'),R('lean',1,{stick:6,leaf:8,rope:2},0,'camp'),R('bed',1,{stick:4,leaf:6},0,'camp'),R('furnace',1,{stone:12},1,'camp'),R('chest',1,{plank:8},1,'camp'),R('rain',1,{stick:4,plank:4,cloth:1},1,'camp'),R('trap',1,{stick:8,rope:2},1,'camp'),
 R('cloak',1,{hide:1,rope:2},1,'way'),R('vest',1,{iron:6,rope:2},1,'way'),R('compass',1,{iron:1,gold:1},1,'way'),R('watch',1,{gold:2,crystal:1},1,'way'),R('signal',1,{stone:12,log:6},1,'way'),R('raft',1,{log:10,rope:6},1,'way')];
// الفرن والموقد: ماذا يصير كل شيء، وكم ثانية
export const SMELT={ironore:['iron',9],goldore:['gold',11],sand:['b_glass',6],clay:['brick',6],log:['coal',8],fish:['fishc',7],crab:['crabc',7],bottles:['bottlec',7]};
export const COOK=['fish','crab','bottles'];
// مراحل نار الإشارة والطوف بعد ما تنحط
export const STAGES={signal:[null,{log:6},{log:6},{log:6},{leaf:12,stick:8}],raft:[null,{rope:6,stick:6},{log:2,rope:4},{cloth:3,rope:2}]};
// ما يعطيه كل مصدر، والمعول المطلوب، وصلابته بالثواني على الأداة الخشبية
export const NODES={
 tree:{by:'axe',hard:4.2,drop:{log:[3,4],stick:[1,3]},n:'شجرة'},palm:{by:'axe',hard:3.6,drop:{log:[2,2],leaf:[5,8],coconut:[1,3]},n:'نخلة'},
 banana:{by:'axe',hard:1.2,drop:{fiber:[3,5],leaf:[2,3],banana:[2,4]},n:'شجرة موز'},bamboo:{by:'axe',hard:1.4,drop:{stick:[6,9]},n:'خيزران'},
 rock:{by:'pick',tier:1,hard:3,drop:{stone:[4,6]},n:'صخرة'},cliff:{by:'pick',tier:1,hard:2.6,drop:{stone:[2,3]},n:'جبل صخري'},
 coal:{by:'pick',tier:1,hard:3.4,drop:{coal:[3,5],stone:[1,2]},n:'عرق فحم'},ironore:{by:'pick',tier:2,hard:5,drop:{ironore:[3,4],stone:[1,2]},n:'عرق حديد'},
 goldore:{by:'pick',tier:3,hard:6.4,drop:{goldore:[2,4]},n:'عرق ذهب'},crystal:{by:'pick',tier:3,hard:8,drop:{crystal:[2,3]},n:'بلور أزرق'},
 sand:{by:'shov',hard:1.1,drop:{sand:[1,1]},n:'رمل'},clay:{by:'shov',hard:1.5,drop:{clay:[2,3]},n:'طين'},dirt:{by:'shov',hard:1.4,drop:{},n:'تراب'}};
export const LEVELS={
 easy:{n:'هادي',d:'الجوع أبطأ والفهد حذر. للي يبي يبني ويستكشف.',decay:.68,agg:.028,speed:7.0,wind:.75,dmg:13,shark:.6,sharkWait:9,sharkDmg:22,hp:70,sick:.6,cold:.7,nights:1.4,keep:1},
 hard:{n:'صعب',d:'التجربة المقصودة. كل ليلة تحتاج استعداد.',decay:1,agg:.045,speed:8.2,wind:.55,dmg:21,shark:1,sharkWait:4,sharkDmg:34,hp:100,sick:1,cold:1,nights:1,keep:1},
 brutal:{n:'بلا رحمة',d:'حياة وحدة. إذا متّ تنحذف الرحلة.',decay:1.28,agg:.065,speed:9.0,wind:.42,dmg:30,shark:1.5,sharkWait:2.5,sharkDmg:46,hp:135,sick:1.2,cold:1.3,nights:.8,keep:0}};
export const PAGES={
 wreck:{t:'سجل السفينة',who:'القبطان سالم',b:'اليوم السابع. العاصفة كسرت الصاري ودخل الماء من كل مكان. إذا لقيت هذي الورقة فأنت عايش، والباقي عليك. الصناديق على الشاطئ فيها قماش وألواح. اجمعها قبل ما ياخذها البحر.'},
 pond:{t:'عن الماء',who:'سالم',b:'لقينا بركة تحت الشلال. ماؤها حلو لكنه مرّضنا يومين. اغلوه على النار أول، أو اجمعوا المطر.'},
 oldcamp:{t:'السفينة الكبيرة',who:'سالم',b:'كل يومين تمر سفينة شحن من جنوب الجزيرة، نسمع بوقها قبل ما نشوفها. صرخنا وما سمعنا أحد. لو كان عندنا نار كبيرة على قمة الجبل كان شافونا. خشبنا خلص، وخالد تعبان.'},
 lookout:{t:'الجزيرة الصغيرة',who:'خالد',b:'خبّيت مسدس الإشارة في صندوق على الجزيرة الصغيرة جنوب شرق. طلقة وحدة تكفي إذا السفينة قريبة. الطريق بالسباحة، والقرش يعرفه أحسن مني.'},
 cove:{t:'الطوف',who:'سالم',b:'جذوع وحبال وشراع. هذا كل اللي يحتاجه الطوف. لكن لا تطلع بدون ماء نقي وأكل مشوي، ولا تطلع والبحر هايج. أنا طالع بكرة الفجر.'},
 north:{t:'العيون الصفر',who:'خالد',b:'يجي بعد المغرب. ما تسمعه، تشوف عيونه بس. ما يقرّب من النار. إذا نزل بجسمه ووقف، اضربه أو اركض على جنب، لأنه بيقفز.'}};
export const QUESTS=[
 {id:'gather',t:'اجمع 4 عصي و5 أحجار و3 ألياف',h:'العصي والأحجار على الأرض. الألياف من السرخس والقصب.',c:s=>[['stick',4],['stone',5],['fiber',3]].map(([i,n])=>[s.got[i]||0,n])},
 {id:'log',t:'اكسر شجرة أو نخلة بيدك',h:'قف عندها واستمر بالضغط على زر الضرب إلى أن تطيح.'},
 {id:'bench',t:'اصنع طاولة عمل وحطّها',h:'الجذع يصير ألواحًا، والألواح تصير عصيًّا وطاولة. كلها من الحقيبة.'},
 {id:'pick',t:'اصنع معولًا خشبيًا',h:'افتح طاولة العمل، والحبل من ثلاث ألياف.'},
 {id:'fire',t:'حط موقدًا وولّعه',h:'خمسة أحجار وأربع عصي. بعدها افتحه وحط الوقود.'},
 {id:'lean',t:'جهّز سقفًا ينام تحته',h:'مأوى السعف أسرع شيء قبل الليل، أو ابنِ غرفة بالمكعبات.'},
 {id:'night',t:'عدّ أول ليلة',h:'نم تحت سقف، أو خلّك عند النار. الفهد يصيد في الظلام.'},
 {id:'stonep',t:'طوّر معولك إلى حجري',h:'اكسر الصخور بالمعول الخشبي. الحجري يكسر الحديد.'},
 {id:'furnace',t:'اصنع فرن صهر',h:'12 حجرًا على طاولة العمل.'},
 {id:'iron',t:'اصهر أول سبيكة حديد',h:'العروق البنية المحمرّة في المرتفعات وشمال الجزيرة. الفحم أسود لامع.'},
 {id:'cook',t:'اشو وجبة أو اغلِ ماء',h:'سلطعون من الشاطئ، أو سمكة بالرمح، أو ماء البركة.'},
 {id:'ironp',t:'اصنع معولًا حديديًا',h:'أربع سبائك. بعده تقدر على الذهب والبلور قرب القمة.'},
 {id:'oldcamp',t:'فتّش المخيم القديم',h:'في غرب الجزيرة. أحد كان هنا قبلك.',p:'oldcamp'},
 {id:'escape',t:'اطلع من الجزيرة',h:'ثلاث طرق: نار على القمة والسفينة تمر، أو مسدس الإشارة، أو طوف مجهّز.'}];
export const PLACES={start:'شاطئ البداية',wreck:'حطام السفينة',pond:'الشلال',oldcamp:'المخيم القديم',peak:'القمة',lookout:'المطل',islet:'الجزيرة الصغيرة',cove:'الخليج',north:'الشاطئ الشمالي'};
export const ENDS={
 signal:{t:'شافوا نارك',b:'الدخان طلع فوق الجبل، والسفينة غيّرت طريقها. بعد ساعة كان القارب على الشاطئ.'},
 flare:{t:'طلقة وحدة تكفي',b:'النور الأحمر انعكس على البحر، والبوق ردّ عليك ثلاث مرات. راجع لأهلك.'},
 raft:{t:'البحر أخذك لبيتك',b:'الجزيرة صغرت وراك إلى أن اختفت. ثلاثة أيام في البحر، وبعدها ظهر الساحل.'}};
export const DEATH={hunger:'الجوع هدّك.',thirst:'العطش غلبك.',cold:'البرد تمكّن منك.',panther:'الفهد كان أسرع.',shark:'القرش سحبك تحت.',drown:'خلص نفَسك تحت الماء.',fall:'الطيحة كانت قوية.',bleed:'نزفت كثيرًا.',sick:'التسمم أنهكك.',fire:'النار حرقتك.'};

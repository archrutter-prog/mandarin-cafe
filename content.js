/* Week 1 teaching content. The page and tools/build-audio.mjs both read this file.
   say / hear = whole sentences that join the repeat list that day. tones = how the word is actually SAID (0 = light). src: "native" = human recording, "synth" = computer voice. */
const CONTENT = {
  words: {
    nihao:   {zh:"你好", syl:["nǐ","hǎo"], tones:[2,3], en:"hello", src:"synth", note:"Two dipping tones in a row, so the first one rises. It's written nǐ hǎo but said ní hǎo. On its own, nǐ means “you”."},
    xiexie:  {zh:"谢谢", syl:["xiè","xie"], tones:[4,0], en:"thank you", src:"native", note:"x is a soft “sh” made with a smile. The second half is short and light."},
    zaijian: {zh:"再见", syl:["zài","jiàn"], tones:[4,4], en:"goodbye", src:"native", note:"Both halves fall sharply. jiàn sounds close to “jyen”."},
    wo:      {zh:"我", syl:["wǒ"], tones:[3], en:"I, me", src:"native", note:"Keep it low. It only rises at the end when you say it alone."},
    yao:     {zh:"要", syl:["yào"], tones:[4], en:"want", src:"native", note:"Falls hard, like a firm “No!”. wǒ yào means “I want”, and it's polite enough in a café."},
    shenme:  {zh:"什么", syl:["shén","me"], tones:[2,0], en:"what", src:"native", note:"It sits where the answer will go. “What do you want?” is literally “you want what?”"},
    cha:     {zh:"茶", syl:["chá"], tones:[2], en:"tea", src:"native", note:"Rises, like asking “huh?”"},
    shui:    {zh:"水", syl:["shuǐ"], tones:[3], en:"water", src:"native", note:"Close to “shway”, kept low."},
    kafei:   {zh:"咖啡", syl:["kā","fēi"], tones:[1,1], en:"coffee", src:"native", note:"Hold both halves high and flat, as if singing one note. This one is HSK 2."},
    yibei:   {zh:"一杯", syl:["yì","bēi"], tones:[4,1], en:"a cup of", src:"synth", note:"One is yī by itself, but it falls here: yì bēi. Put it before the drink: yì bēi chá, a cup of tea."},
    rede:    {zh:"热的", syl:["rè","de"], tones:[4,0], en:"hot, a hot one", src:"synth", note:"Curl your tongue back for the r. de turns “hot” into “a hot one”."},
    buyao:   {zh:"不要", syl:["bú","yào"], tones:[2,4], en:"don't want", src:"synth", note:"bù means “not”. Before a falling tone it rises instead, so you say bú yào."},
    ma:      {zh:"吗", syl:["ma"], tones:[0], en:"makes it a yes/no question", src:"native", note:"Add it to the end of a sentence and it becomes a question. Say it lightly."},
    duoshaoqian: {zh:"多少钱", syl:["duō","shao","qián"], tones:[1,0,2], en:"how much is it?", src:"synth", note:"Literally “how much money”. q is like “ch” made with a smile."},
    kuai:    {zh:"块", syl:["kuài"], tones:[4], en:"yuan (money)", src:"native", note:"The everyday word for yuan. It comes after the number."},
    wu:      {zh:"五", syl:["wǔ"], tones:[3], en:"five", src:"native", note:"Just “woo”, kept low."},
    shi:     {zh:"十", syl:["shí"], tones:[2], en:"ten", src:"native", note:"Order matters: shí wǔ is 10 + 5 = 15, but wǔ shí is 5 × 10 = 50."},
    duibuqi: {zh:"对不起", syl:["duì","bu","qǐ"], tones:[4,0,3], en:"sorry", src:"native", note:"When you hear this in a café, listen hard. Something is about to change."},
    meiyou:  {zh:"没有", syl:["méi","yǒu"], tones:[2,3], en:"don't have, there isn't", src:"native", note:"Never bù yǒu. “Have” is always made negative with méi."},
    you:     {zh:"有", syl:["yǒu"], tones:[3], en:"have, there is", src:"native", note:"Sounds like “yo”, kept low."}
  },
  lines: {
    hi:        {zh:"你好！", py:"Nǐ hǎo!", en:"Hello!", w:["nihao"]},
    thanks:    {zh:"谢谢！", py:"Xièxie!", en:"Thank you!", w:["xiexie"]},
    bye:       {zh:"再见！", py:"Zàijiàn!", en:"Goodbye!", w:["zaijian"]},
    thanksbye: {zh:"谢谢，再见！", py:"Xièxie, zàijiàn!", en:"Thank you, goodbye!", w:["xiexie","zaijian"]},
    want:      {zh:"你要什么？", py:"Nǐ yào shénme?", en:"What would you like?", w:["yao","shenme"]},
    wantcha:   {zh:"我要茶。", py:"Wǒ yào chá.", en:"I'd like tea.", w:["wo","yao","cha"]},
    cupcha:    {zh:"我要一杯茶。", py:"Wǒ yào yì bēi chá.", en:"I'd like a cup of tea.", w:["wo","yao","yibei","cha"]},
    cupkafei:  {zh:"我要一杯咖啡。", py:"Wǒ yào yì bēi kāfēi.", en:"I'd like a cup of coffee.", w:["wo","yao","yibei","kafei"]},
    cupshui:   {zh:"我要一杯水。", py:"Wǒ yào yì bēi shuǐ.", en:"I'd like a cup of water.", w:["wo","yao","yibei","shui"]},
    hot:       {zh:"要热的吗？", py:"Yào rè de ma?", en:"Would you like it hot?", w:["yao","rede","ma"]},
    hotyes:    {zh:"要热的。", py:"Yào rè de.", en:"Yes, hot please.", w:["yao","rede"]},
    hotno:     {zh:"不要热的。", py:"Bú yào rè de.", en:"No, not hot.", w:["buyao","rede"]},
    howmuch:   {zh:"多少钱？", py:"Duōshao qián?", en:"How much is it?", w:["duoshaoqian"]},
    p5:        {zh:"五块。", py:"Wǔ kuài.", en:"5 yuan.", w:["wu","kuai"]},
    p10:       {zh:"十块。", py:"Shí kuài.", en:"10 yuan.", w:["shi","kuai"]},
    p15:       {zh:"十五块。", py:"Shíwǔ kuài.", en:"15 yuan.", w:["shi","wu","kuai"]},
    p50:       {zh:"五十块。", py:"Wǔshí kuài.", en:"50 yuan.", w:["wu","shi","kuai"]},
    nokafei:   {zh:"对不起，没有咖啡。有茶，你要吗？", py:"Duìbuqǐ, méiyǒu kāfēi. Yǒu chá, nǐ yào ma?", en:"Sorry, there's no coffee. There's tea, would you like that?", w:["duibuqi","meiyou","you"]},
    nocha:     {zh:"对不起，没有茶。有咖啡，你要吗？", py:"Duìbuqǐ, méiyǒu chá. Yǒu kāfēi, nǐ yào ma?", en:"Sorry, there's no tea. There's coffee, would you like that?", w:["duibuqi","meiyou","you"]},
    okcha:     {zh:"好，我要一杯茶。", py:"Hǎo, wǒ yào yì bēi chá.", en:"OK, I'd like a cup of tea.", w:["wo","yao","yibei","cha"]},
    okkafei:   {zh:"好，我要一杯咖啡。", py:"Hǎo, wǒ yào yì bēi kāfēi.", en:"OK, I'd like a cup of coffee.", w:["wo","yao","yibei","kafei"]}
  },
  syllables: {ma:["mā","má","mǎ","mà"], ba:["bā","bá","bǎ","bà"], cha:["chā","chá","chǎ","chà"], shui:["shuī","shuí","shuǐ","shuì"],
    yao:["yāo","yáo","yǎo","yào"], bei:["bēi","béi","běi","bèi"], kuai:["kuāi","kuái","kuǎi","kuài"], wu:["wū","wú","wǔ","wù"],
    shi:["shī","shí","shǐ","shì"], qian:["qiān","qián","qiǎn","qiàn"]},
  days: [
    {can:"Say hello, thank you and goodbye", words:["nihao","xiexie","zaijian"], say:[], hear:[], tones:[1,4], syl:["ma","ba"], gift:"The lamp is lit"},
    {can:"Order a tea", words:["wo","yao","shenme","cha"], say:["wantcha", "thanksbye"], hear:["want"], tones:[2,3], syl:["ma","ba","cha"], gift:"A teapot on the counter"},
    {can:"Order a cup of anything on the menu", words:["shui","kafei","yibei"], say:["cupcha", "cupkafei", "cupshui"], hear:[], tones:[1,2,3,4], syl:["ma","cha","shui","bei"], gift:"Cups on the shelf"},
    {can:"Say whether you want it hot", words:["rede","buyao","ma"], say:["hotyes", "hotno"], hear:["hot"], tones:[1,2,3,4], syl:["ba","yao","bei","shui"], gift:"A red flask on the shelf"},
    {can:"Ask the price and understand the answer", words:["duoshaoqian","kuai","wu","shi"], say:[], hear:["p5", "p10", "p15", "p50"], tones:[1,2,3,4], syl:["kuai","wu","shi","yao"], gift:"A till on the counter"},
    {can:"Cope when they've run out", words:["duibuqi","meiyou","you"], say:["okcha", "okkafei"], hear:["nokafei", "nocha"], tones:[1,2,3,4], syl:["qian","wu","shi","kuai"], gift:"A menu on the wall"},
    {can:"Handle the whole visit, surprises included", words:[], say:[], hear:[], tones:[1,2,3,4], syl:["ma","cha","yao","wu","shi","qian"], gift:"A cat has moved in"}
  ]
};
if (typeof module !== "undefined") module.exports = CONTENT;

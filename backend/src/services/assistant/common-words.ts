/**
 * Words that people write all the time in English or about programming, and that somebody can also be called. A part of
 * a name that is one of them is taken out only with a capital letter, or "max" and "will" would vanish from questions.
 */
export const commonWords = new Set(
  `
  a b c d e f g h i j k l m n o p q r s t u v w x y z
  ai am an as at be by db do go he hi id if in io is it js me my no of oh ok on or os so ts ui up us we
  able about above accept access action active actual add admin after again age ago air all allow alone along already also
  alter always among amount and angel animal another answer any anything app appear apple apply april area argument around
  array art ash ask aspect assert async atom attack august aurora author auto autumn available average await away back bad
  bake baker ball band bang bank banks bar base basic bay beach bean bear beautiful because become bee been before begin
  behind being bell below berry best beta better between big bill binary bind bird bishop bit black blank blaze blessing
  block blue board bob body bold bond book bool boolean booth born both bottom bound box boy branch brand brave bread break
  bridge brief bright bring brook brooks brother brown browser buck bud bug build burn bush but butler button buy byte cache
  call came can candy cannot cap car card care carol carpenter carry carter case cash cast catch cause cell center central
  century certain chain chance chandler change char character chase chat check cherry chess child chin choice choose
  christian chuck church circle city class clay clean clear clerk click clock close cloud cloudy club code cody coin cold
  cole college color colour column come common compare compile compiler complete complex component compute computer concept
  condition connect console const constant contain content context continue control convert cook cookie cool cooper copy
  coral core corner correct cost could count counter country course cover craft create crystal cup current curry custom cut
  cycle daily daisy dale dart dash data database date dawn day days dead deal dean dear debug decide deep default define
  delete delta demo den depth derive describe design desk destiny detail diamond dictionary did die differ difference
  different digit direct disk display divide doc does dog dollar done door dot double down draw dream drew drive drop dry
  duke during each eagle earl early earth easy ebony echo edge edit effect either element else ember emerald empty
  employer end engine english enjoy enough enter entry enum equal error eve even event ever every exact example except
  expect explain export express extra eye face fact factor fail faith fall false fame family fan far farmer fast father
  fault favor faye feature feel fetch few field fields file fill filter final find fine finish fire first fish fisher fit
  five fix flag flash flat float florence flow flower floyd fly focus folder follow food foot for force ford form format
  forest forever forward found four fox frame framework frank free french fresh friend from front full fun function further
  future gale game garden gate gather gene general genesis get gift give given glass global glory goes gold good got grace
  graham grand grant graph gray great green grey grid ground group grow guard guess guest guide guy had hair half hall hand
  handle hang happen happy hard harmony has hash have hazel head heap heart heat heather heaven height hello help helper her
  here high hill him himself his history hit hold holly home honest honey honor hook hop hope host hot hour house how
  however huge human hunt hunter ice idea image import include index indigo info inner input insert inside instance instead
  int integer interest interface into iris iron island issue item its ivy jack jade jam jar jasmine java jean jest jewel job
  join journey joy judge juice julia july jump june junior just justice keep ken kernel key keys kid kind king kit kitchen
  know known lake lamb lamp lance land lane language large lark last late later laugh laurel law lay layer lead leader leaf
  learn learner least leave left legacy legend length less lesson let letter level levy liberty library life light like lily
  limit line link linked list listen little live load local lock log logic long look loop lord lose lost lot lotus louis
  love low lower lucky luna lynx machine made magic main major make man manager many map marble march mark marker market mars
  marsh marshal marshall mason mass master match math matrix matter max maximum may maybe mean means meet melody melon
  member memory mercy merge merit merry message method mid middle might mile miles milk mill miller min mind mine mini
  minimum minor minute mirror miss mist mix mock mode model module moment money month moon more morning most mother mouse
  move much music must name native nature near need never new next nice nick night nine node noel noble none noon nor norm
  normal north not note nothing notice now null number object ocean odd off offer office often old olive one only opal open
  operator option order origin other our out outer output outside over own pack package page pair paper parent park parker
  parks part pascal pass past pat patch path patience pattern pause pay peace peach peak pearl pen penny people pepper per
  perfect person pet phone phrase pick piece pike pilgrim pine pink pipe piper pitch pixel place plan plane plant play
  player please plot plus point pointer pole pool pop port porter post potter pound power precious press pretty price pride
  prime prince princess print private problem process produce product profile program project promise proof protected proud
  prove public pull pure push put python quality quarter queen query question queue quick quiet quote race rain rainbow
  random range rank rate raven ray reach read reader ready real reason record red reduce reed reef reference regular relate
  remember remove render repeat replace reply report request require research reset resolve rest result return reverse
  review rich ride ridge right ring ripple rise river rivers road rob robin rock rocky role roll root rose round route row
  royal ruby rule run rush russet rust rusty safe sage sailor saint sale sam same sample san sand sandy save savvy say
  scala scale school science scope score scout screen script sea search season second see seem select self send sense
  sequence serve server service set seven shade shadow shallow shape share sharp shell shepherd shift shine ship shop short
  should show side sierra sign silver simple since single sister sit site six size skill skip sky sleep slice slow small
  smart smile snow software solution solve some someone son song soon sort sound source south space spark speed spell spring
  sql square stack standard star start state statement static stay step sterling still stone stop store storm story stream
  street strict string strong student study style subject such sugar sum summer sun sunday sunny super sure swift switch
  symbol syntax system tab table tag take talk tan tanner target task taylor teach team tell temple ten tensor term terminal
  test text than thank that the their them then theory there these they thing think third this thorn those though thought
  thread three through throw time timer tiny tip title today together token too tool top topic total touch toward tower town
  trace track train trait travel tree trial trinity trip true trust truth try tuesday tuple turn turner twig two type under
  undefined understand unicorn union unique unit unity until update upon upper use user using valid value van var variable
  various vector vera version very victor victory video view viola violet virtual visit void wade wait walk walker wall want
  war ward warm wash was watch water wave way wealth weaver web week well wells went were west wharf what wheat wheel when
  where which while white who whole why wide wild will win wind window wing winner winter wise wish with within without wolf
  woman wonder wood woods word work worker world worth would wrap wren write wrong yard year yellow yes yet yield you young
  your zero zip zone
  `
    .trim()
    .split(/\s+/),
);

/** Words that end with an "s" and are not the plural of a word above. With a name like "Alia" or "Thi", they stay as they are. */
export const otherWordsWithS = new Set(
  `
  as was us is its this thus has does yes always across unless besides sometimes perhaps alas whereas ours yours hers theirs
  access address alias amiss analysis anonymous args asbestos asynchronous atlas aws axis basis bias bonus boss bus business
  bypass campus canvas census chaos chess class compass consensus continuous cors corpus cross css curious dangerous dns
  dress emphasis enormous express famous focus gas genius glass gloss grass gross guess hypothesis ios jenkins js keras kiss
  kubernetes kwargs lens less linguistics locus loss mass mathematics maths mess minus miss modulus mongoose mysterious
  nervous news nexus numerous numbers obvious os pandas params parenthesis pass physics plus precious press previous
  process progress props radius redis regardless rss sass serious series simultaneous species stats statistics status stress
  success synchronous synopsis synthesis tennis thesis tls toss tries ts various versus virus vs whitespaces windows xss
  `
    .trim()
    .split(/\s+/),
);

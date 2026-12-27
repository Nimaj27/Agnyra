import { pointsSecteur, adressesSecteur, adressesSansSecteur, cleBaseCommune, indexerPassages, etatsAdresses } from "./geoloc.js";
// Échappement HTML des données de secteur affichées dans les popups Leaflet.
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
// ── Polygones précalculés des secteurs découpés ──
// Générés par partition de Voronoï sur les 11 zones, à partir des
// coordonnées GPS réelles de chaque foyer (Base Adresse Nationale).
// Garantie mathématique : aucun chevauchement possible entre secteurs.
const POLYGONES_SECTEURS = {"Ménilles Bas":{"type":"Polygon","coordinates":[[[1.3651436,49.0259307],[1.3638979,49.0263312],[1.3619603,49.0276722],[1.3618921,49.0280536],[1.3622209,49.0286954],[1.3633032,49.0290874],[1.3633727,49.0292419],[1.3631178,49.0295761],[1.3619861,49.030208],[1.3612572,49.0302395],[1.3605916,49.0304996],[1.3604985,49.0307357],[1.3609309,49.0313639],[1.3609305,49.0317217],[1.360444,49.0329658],[1.3600009,49.0334101],[1.3583891,49.0341811],[1.3521763,49.0357874],[1.349936,49.0371517],[1.3496181,49.0376746],[1.3490465,49.0381506],[1.3459735,49.039559],[1.3445255,49.0404531],[1.3433342,49.0418949],[1.3427838,49.0435552],[1.3424165,49.044031],[1.3417415,49.0446069],[1.3407152,49.0448029],[1.3403511,49.0451108],[1.3399978,49.0457679],[1.3399453,49.0464321],[1.3395609,49.0475048],[1.3395265,49.0479476],[1.3389868,49.048241],[1.3377439,49.0483396],[1.3368834,49.0490949],[1.337017,49.0505134],[1.3371569,49.0508639],[1.3386533,49.0520647],[1.3389542,49.0521091],[1.3393715,49.0516633],[1.3406163,49.0508513],[1.3445293,49.0474244],[1.347686,49.0449361],[1.3517517,49.0424969],[1.3530041,49.0435211],[1.3540881,49.0431226],[1.3576896,49.0424678],[1.3595134,49.0419109],[1.3597905,49.0428791],[1.3600509,49.0454595],[1.3621241,49.0446019],[1.3630006,49.0452306],[1.3633143,49.0452629],[1.3645884,49.0435183],[1.3651971,49.0431864],[1.3656116,49.0433299],[1.3668025,49.0443882],[1.3666472,49.0445226],[1.3667006,49.0446459],[1.3674297,49.0453526],[1.3683352,49.0456959],[1.3690048,49.0461322],[1.3747302,49.0491217],[1.3692921095732344,49.04628221780997],[1.3701477217473332,49.04029345324826],[1.3697980922046362,49.039816145684895],[1.3674013641898737,49.03846979560348],[1.367045422762067,49.03840628786493],[1.3666446958236367,49.03856717964837],[1.3654090268265187,49.04023866430508],[1.363677316093007,49.03994933190867],[1.3629858526745744,49.0393481719689],[1.3625731661933655,49.03876579742804],[1.3621644471274854,49.03864343645469],[1.3618193191962868,49.03873545930246],[1.3614893017898781,49.03899639460609],[1.3613394334822801,49.03931544358525],[1.3611545342186313,49.040742073098905],[1.3611784307594976,49.04195210999199],[1.360111400880872,49.04258510460306],[1.359875828120935,49.04249503148554],[1.3589324437514936,49.03912203384962],[1.3589767551260723,49.03861127043707],[1.3594516970120698,49.03836313444587],[1.3601038142008295,49.038362606496854],[1.3604233954486853,49.0382191864744],[1.3607383920619824,49.03763027609996],[1.361477363086098,49.03699504486014],[1.3619672247020782,49.03575632397045],[1.3630924587061761,49.03538380940621],[1.3635830781853588,49.034718994469486],[1.364728003061852,49.0338010236794],[1.3648406949316916,49.03325074765698],[1.3644315772396631,49.03266715149668],[1.3642296545103314,49.03138085228129],[1.3646543703791487,49.03092934463338],[1.3647614702177875,49.0300683669058],[1.3650811061294132,49.0298033289702],[1.3658790798039397,49.02955079229983],[1.3661460729933936,49.02930437362916],[1.3672474724543477,49.02646414684677],[1.3671569769921204,49.02574994237699],[1.3651436,49.0259307]]]},"Ménilles Haut":{"type":"Polygon","coordinates":[[[1.359572964268425,49.03836731361368],[1.358996634537369,49.038580963647185],[1.3589293251244976,49.03910445747013],[1.3598694115936856,49.04247877196718],[1.3600087532354834,49.04259778024224],[1.3611784307594976,49.04195210999199],[1.3611545342186313,49.040742073098905],[1.3613394334822801,49.03931544358525],[1.3615370911636233,49.03894362413087],[1.3619514568980233,49.03867787580629],[1.3625731661933655,49.03876579742804],[1.3629858526745744,49.0393481719689],[1.3636608238773738,49.03994226197716],[1.3653749277377691,49.040237510312785],[1.3655405327629235,49.04016841851086],[1.3664245471727932,49.03878316826319],[1.367045422762067,49.03840628786493],[1.3674013641898737,49.03846979560348],[1.3697980922046362,49.039816145684895],[1.3700956838763072,49.04015556360655],[1.3701707405512364,49.040512837963966],[1.3692921095732344,49.04628221780997],[1.3747302,49.0491217],[1.3755253,49.0496951],[1.3777028,49.046998],[1.3779449,49.0464753],[1.3794486,49.0477869],[1.3831256,49.0462051],[1.3868893,49.0448325],[1.3873969,49.0456426],[1.3890682,49.04511],[1.3935136,49.0430609],[1.3972273,49.045544],[1.3996038,49.0469349],[1.4035349,49.0448165],[1.4051532,49.0441735],[1.4034134,49.0432554],[1.4044426,49.0427358],[1.4019101,49.0415189],[1.4008855,49.0412093],[1.3972408,49.0415204],[1.3958893,49.0413165],[1.3923903,49.0415176],[1.3904145,49.0410896],[1.3886078,49.0399939],[1.3895107,49.0386877],[1.3891179,49.0383052],[1.3900259,49.0368366],[1.3891332,49.0364039],[1.3863574,49.034614],[1.3840695,49.0337798],[1.3830724,49.0335561],[1.3822568,49.0328429],[1.3812692,49.0324119],[1.380903,49.0320105],[1.3814086,49.0306076],[1.3813392,49.0298596],[1.3810611,49.0295783],[1.3829716,49.0286803],[1.3811216,49.0279841],[1.3780039,49.0265392],[1.3767324,49.0267184],[1.3752747,49.0264977],[1.37502,49.02676],[1.3742646,49.0264337],[1.3743827,49.026163],[1.371791,49.0250674],[1.3692592,49.0245052],[1.3690524,49.0246086],[1.3688453,49.0252598],[1.3681387,49.0253456],[1.3671569769921201,49.02574994237699],[1.3672474724543477,49.02646414684677],[1.3661825175834328,49.029240628585136],[1.3659420106596356,49.0295129591638],[1.3650639312644945,49.02981153725986],[1.3647301140003316,49.03011429491676],[1.3646543703791487,49.03092934463338],[1.3642177622640332,49.031450088705945],[1.3644315772396631,49.03266715149668],[1.3648406949316916,49.03325074765698],[1.364728003061852,49.0338010236794],[1.3635830781853588,49.034718994469486],[1.3630924587061761,49.03538380940621],[1.3619672247020782,49.03575632397045],[1.3615166527261104,49.036931682936604],[1.3607383920619824,49.03763027609996],[1.3604767311407837,49.038172718016426],[1.3601038142008295,49.038362606496854],[1.359572964268425,49.03836731361368]]]},"Pacy Nord-Ouest 2":{"type":"Polygon","coordinates":[[[1.3733295414951965,49.02644035584297],[1.3740866516446153,49.02574222393634],[1.3756698433604395,49.02532484615321],[1.376164485327952,49.02465956101691],[1.3769435979456535,49.02434649316134],[1.3767384917106065,49.0235987799856],[1.3768394908422104,49.02319497133725],[1.3779112227837684,49.02261943281651],[1.377807008053335,49.02182481649873],[1.3769518606733935,49.020683302387226],[1.3770981568324576,49.01974675977614],[1.3768309524421551,49.01929261912613],[1.376614639309557,49.01948515004826],[1.3760565241953837,49.01917703025897],[1.3752616611596375,49.01943843043718],[1.3748350970304057,49.01983234070799],[1.3738051783143355,49.01968633508755],[1.3731149525414197,49.020264609271415],[1.3724348371846806,49.020417306932835],[1.371960504066739,49.01926363365888],[1.3705249684683811,49.02206648524128],[1.3704833117182078,49.02250906508276],[1.3713400778390923,49.0253292816787],[1.3733295414951965,49.02644035584297]]]},"Pacy Ouest 2":{"type":"Polygon","coordinates":[[[1.3720201605864153,49.01936619490721],[1.3722885509200535,49.01978390320334],[1.3722711415034579,49.02030730744363],[1.372452220577467,49.020416614851364],[1.3731149525414197,49.020264609271415],[1.3737371543079913,49.01970581478901],[1.3748526039500268,49.019830048087925],[1.3752616611596375,49.01943843043718],[1.376051356855728,49.01918320266707],[1.3758158673748853,49.019061024017795],[1.375695699170425,49.01850900643293],[1.3761542945279686,49.01802070182311],[1.376488258294149,49.0172030277443],[1.3758836025106078,49.016306515718064],[1.376686185784939,49.01514503396021],[1.3774073769870214,49.01477323485785],[1.3774811195585979,49.0136722955696],[1.3770095543435361,49.01336137320899],[1.3753491,49.0131119],[1.3740345,49.0132408],[1.3726102691843525,49.012904544548576],[1.3719673738087086,49.014527680815064],[1.3720201605864153,49.01936619490721]]]},"Pacy Sud 2":{"type":"Polygon","coordinates":[[[1.3857899729591554,49.01563196343777],[1.3856028554676068,49.014812040098874],[1.385869763037953,49.01439418040452],[1.3864833078422443,49.01423902401868],[1.3871720200374853,49.013768846177236],[1.3880518494000895,49.013834123452014],[1.388364318938864,49.01350169868104],[1.388453123144457,49.01213513194706],[1.3890350361179022,49.011645969062506],[1.3900355006143845,49.01017776104763],[1.3902519679267222,49.00898139657736],[1.3893142173168656,49.00910574487741],[1.3891335315284106,49.00990853676225],[1.388512736764056,49.010775804464046],[1.388044921216393,49.01109894621444],[1.3871225836597938,49.01108378627858],[1.386716328748053,49.01021398716429],[1.3846077052412673,49.011268806042146],[1.382500834320743,49.0116217242666],[1.3827953222973357,49.012565153395904],[1.3822755944098146,49.0131657083852],[1.3817264257089674,49.01311462044856],[1.3813410396051646,49.012818405447646],[1.3812268833427122,49.01241542463037],[1.3813632474717408,49.01181227942923],[1.3803425810592922,49.011983249456165],[1.3792693762623998,49.012423387139066],[1.379529169142365,49.012921468884215],[1.3798489515501116,49.0128542932687],[1.3808849278210578,49.013359538739564],[1.381568301646269,49.013318894626934],[1.381802980689692,49.01429997376106],[1.3823174841907828,49.0145747357911],[1.3830052562879696,49.014599007083326],[1.3838044981239375,49.015645843959234],[1.3851771261707582,49.01583287488971],[1.3857899729591554,49.01563196343777]]]},"Pacy Sud":{"type":"Polygon","coordinates":[[[1.3857404771894024,49.01467927345659],[1.3866591030771316,49.01505403925389],[1.3873617363144206,49.01464651084443],[1.3876393334668395,49.014119488595846],[1.388289925685029,49.01373813507015],[1.3889770587387014,49.01381310919179],[1.3898749297038056,49.013566435882254],[1.3905583683306912,49.01387130110467],[1.3913580745926482,49.013174473832706],[1.391956395922196,49.01321897866633],[1.393334990146605,49.012822876925256],[1.394457040185477,49.01288552671192],[1.3949492870234395,49.01263959279712],[1.3980192481461182,49.01331214973006],[1.3981362289333734,49.013118232847134],[1.3978825693005181,49.01238681184912],[1.3973168476325273,49.01163301552025],[1.3975003173841436,49.01089757341209],[1.397860472567502,49.010677524471525],[1.3994462489024218,49.01048815943389],[1.4001592505619815,49.009943462308556],[1.4014557415131232,49.01066222820821],[1.4017577432185597,49.008907287544325],[1.4001527376488718,49.00858139153242],[1.3997419269205482,49.00922163721372],[1.3985667409258535,49.00913419900302],[1.398014204848743,49.00992360524357],[1.3972537510525718,49.00992221989152],[1.3960330049881677,49.01047735381253],[1.395566329552945,49.01051199100861],[1.3952189473962964,49.011049688071076],[1.3948385112578496,49.01124045978151],[1.3924879351768389,49.010492916125365],[1.3920582301530495,49.01099727555501],[1.3913875743736217,49.01121256144433],[1.3904278463324435,49.01198144632397],[1.3894015498095695,49.01212381108098],[1.3884915155911952,49.01275889922404],[1.388387320362535,49.0134572660599],[1.3880826188713504,49.01381836929472],[1.3871033348909572,49.01378950499249],[1.3864833078422443,49.01423902401868],[1.385929394409486,49.01435332892561],[1.3857404771894024,49.01467927345659]]]},"Pacy Nord-Ouest":{"type":"Polygon","coordinates":[[[1.3730101663376097,49.02627554592827],[1.3747748523165688,49.02718619204074],[1.3748264684590334,49.027209806654234],[1.3751609986181275,49.02724264337254],[1.381044720500531,49.02423936873141],[1.3829874534787552,49.024081429977514],[1.3823406876199726,49.02271289292331],[1.3822587276546037,49.02154272043739],[1.3818701335118857,49.02103527605761],[1.3816519098903308,49.01964835950825],[1.3808014132144484,49.01951968333602],[1.38018938375953,49.0197940897602],[1.3798775354569364,49.01974176946427],[1.3796038752279778,49.0194842203375],[1.3793695880617514,49.0187366236616],[1.3784798612749538,49.018398785315334],[1.3783005134699833,49.01767316970526],[1.3777698323762377,49.017856131197185],[1.377389237948729,49.01870801659179],[1.3768309524421554,49.01929261912613],[1.3770981568324576,49.01974675977614],[1.3769749280631978,49.02074889306745],[1.377807008053335,49.02182481649873],[1.3779750375374085,49.02242072171915],[1.3778269383318815,49.02273003041466],[1.3771470965599761,49.0229145413612],[1.3768064153974107,49.02325706219835],[1.376745307298003,49.02366880003879],[1.3769877925056127,49.02429261265269],[1.376164485327952,49.02465956101691],[1.3756544726471742,49.02533279212645],[1.3740866516446153,49.02574222393634],[1.3733295414951965,49.02644035584297],[1.3730101663376097,49.02627554592827]]]},"Pacy Ouest":{"type":"Polygon","coordinates":[[[1.3757461230238788,49.0184208800578],[1.3758447035432504,49.019104575770434],[1.3766497717234465,49.01948698343581],[1.377389237948729,49.01870801659179],[1.3776646275922566,49.01795879905539],[1.3780089987015238,49.01771761974666],[1.3791514461673404,49.017716339592944],[1.3799171058614155,49.01818534536281],[1.3809821047771875,49.01758698368125],[1.3810455154318353,49.016504273408565],[1.3813415011395265,49.01621389838411],[1.382009827936525,49.01601311028125],[1.3821526447756145,49.01552135175753],[1.3811526101700047,49.01572285901199],[1.3801507866221083,49.0150470977913],[1.3788361374860278,49.01484977980254],[1.3786302298487456,49.014290727505895],[1.3788940644316539,49.01362587811162],[1.3776506171851906,49.013231506992966],[1.3774239075925172,49.01393320076269],[1.377443194391074,49.01471288319385],[1.376686185784939,49.01514503396021],[1.3758882486946709,49.016289337135916],[1.376365583701617,49.01680828221208],[1.3764855783245369,49.017272826667295],[1.3761542945279686,49.01802070182311],[1.3757461230238788,49.0184208800578]]]},"Pacy Nord-Est":{"type":"Polygon","coordinates":[[[1.38413742641168,49.02398794039656],[1.3848360529098893,49.02314688204838],[1.384953925079616,49.022358921202326],[1.3859443302735928,49.02233722899592],[1.3869275513822592,49.02144925663011],[1.3869283469330338,49.020137038767245],[1.3871600308226852,49.01945349606232],[1.3865701815173488,49.018213208051066],[1.3866246380408107,49.01797666869479],[1.3872351451880338,49.01789402874922],[1.3880891482684645,49.018275434701096],[1.3882570024410907,49.01838894363325],[1.388521272631798,49.018831607901795],[1.3885709659490628,49.01888764763144],[1.3886262121161308,49.01893822171673],[1.3886390240556046,49.01894877949091],[1.3886917807115098,49.01898834109492],[1.3882711608612281,49.01762971636717],[1.3875312627362997,49.01725464641755],[1.3870749115365242,49.01671393693054],[1.3869457672868721,49.01614484682512],[1.3870554324344058,49.015637164512825],[1.3872889667955233,49.015488072440895],[1.3868414173220178,49.014955905664344],[1.3865573406783718,49.01504966781073],[1.3856805147410167,49.0146103564017],[1.3856624414544105,49.01537543995348],[1.3863377144764806,49.01603901300897],[1.3869037287177062,49.01705313007185],[1.3868268433581525,49.01731975933878],[1.3864971905688461,49.017539782306734],[1.3856507656944947,49.01763390580071],[1.385033200207062,49.017182902215644],[1.3844882923791002,49.01720912523081],[1.383676957702176,49.017804901132465],[1.3833905344590298,49.01842898278519],[1.3822235329078187,49.018667489589795],[1.3819876170293814,49.01945210561136],[1.381633247868681,49.01975487981161],[1.3818701335118857,49.02103527605761],[1.3822587276546037,49.02154272043739],[1.3823406876199726,49.02271289292331],[1.3829874430804159,49.02408112152568],[1.38261083340467,49.02411204813547],[1.38413742641168,49.02398794039656]]]},"Pacy Sud-Ouest":{"type":"Polygon","coordinates":[[[1.3786973924814312,49.01451153543504],[1.3788361374860278,49.01484977980254],[1.3801507866221083,49.0150470977913],[1.3811887277965067,49.01572966007416],[1.382344031320066,49.015493025956374],[1.3833480617684515,49.01562454154749],[1.3835596659789813,49.01539857464914],[1.3830052562879696,49.014599007083326],[1.3823174841907828,49.0145747357911],[1.381802980689692,49.01429997376106],[1.381568301646269,49.013318894626934],[1.3808163032239944,49.01334360049734],[1.3798151900480284,49.012845553139705],[1.3787691870740404,49.01289300161493],[1.3788939278787864,49.01368525411526],[1.3786973924814312,49.01451153543504]]]},"Pacy Centre-Ville":{"type":"Polygon","coordinates":[[[1.3792010795051917,49.018617014121254],[1.3798623141349227,49.019734639547046],[1.38018938375953,49.0197940897602],[1.3808014132144484,49.01951968333602],[1.3815175747152981,49.019703249029746],[1.3819779279726387,49.01946693119367],[1.382277097320773,49.01862177668592],[1.3833905344590298,49.01842898278519],[1.383676957702176,49.017804901132465],[1.3844882923791002,49.01720912523081],[1.385033200207062,49.017182902215644],[1.3856689552488708,49.0176332237433],[1.386529776741415,49.017529259839876],[1.386908542548999,49.017069975522205],[1.3859350733685651,49.015641669177434],[1.3851049241275888,49.01583608526643],[1.383937884313329,49.01569125244138],[1.3835436869149993,49.01544362260555],[1.383313772129762,49.015626880390265],[1.3821526447756145,49.01552135175753],[1.382009827936525,49.01601311028125],[1.3813415011395265,49.01621389838411],[1.3810455154318353,49.016504273408565],[1.3810793414738842,49.01741055268993],[1.3808387153145127,49.01769488569524],[1.3798473156023228,49.018202603257826],[1.3792168868406887,49.01773316070912],[1.3783005134699833,49.01767316970526],[1.3785023815935846,49.018425112298935],[1.3792010795051917,49.018617014121254]]]},"Pacy Nord-Est 2":{"type":"Polygon","coordinates":[[[1.384968019331955,49.02234828548741],[1.3847998743283632,49.02320827658544],[1.38413742641168,49.02398794039656],[1.385324434760458,49.02389143993995],[1.3890985408882057,49.02476782441643],[1.390780605957058,49.02344263176994],[1.3929124450341193,49.02247390690973],[1.3927346440331794,49.022162478308395],[1.3905141771561977,49.020973312243854],[1.3901657855506644,49.02057930609795],[1.3899663241123341,49.019942742639735],[1.3886262121161308,49.01893822171673],[1.3882314260975828,49.018364615378495],[1.3869493834990336,49.01786282389718],[1.3865579383474897,49.01814529106472],[1.3871600308226852,49.01945349606232],[1.3869283469330338,49.020137038767245],[1.3869275513822592,49.02144925663011],[1.3859443302735928,49.02233722899592],[1.384968019331955,49.02234828548741]]]},"Pacy Sud-Est":{"type":"MultiPolygon","coordinates":[[[[1.3873497930374479,49.01556446789159],[1.3885441722098788,49.01534935920873],[1.3892751668090575,49.01567941179695],[1.390123544632154,49.01576600214802],[1.3906843345597728,49.01559904722251],[1.3915602543354506,49.016209954866326],[1.3936670777270848,49.01630502048228],[1.3952965724083175,49.017003085300814],[1.395233971960232,49.01588944411919],[1.406909555362959,49.009366679549046],[1.4102504262094604,49.01018495323998],[1.4119913474356036,49.00970144685802],[1.4122593081363057,49.00905045954988],[1.4120435029868212,49.008716719961754],[1.4114060252166076,49.00839270943433],[1.4082513813952842,49.007709197188504],[1.4066869259992176,49.008142538450564],[1.4017577432185597,49.008907287544325],[1.4014557415131232,49.01066222820821],[1.4001592505619815,49.009943462308556],[1.3994462489024218,49.01048815943389],[1.397860472567502,49.010677524471525],[1.3975003173841436,49.01089757341209],[1.3973168476325273,49.01163301552025],[1.3978825693005181,49.01238681184912],[1.3981362289333734,49.013118232847134],[1.3980354206524155,49.01330545274233],[1.3950193444393568,49.01263259191467],[1.394457040185477,49.01288552671192],[1.393334990146605,49.012822876925256],[1.391956395922196,49.01321897866633],[1.3913580745926482,49.013174473832706],[1.3905583683306912,49.01387130110467],[1.3898749297038056,49.013566435882254],[1.3889770587387014,49.01381310919179],[1.3883584886634177,49.013718480828764],[1.3876928371782136,49.014071469350476],[1.3873882297117464,49.01462266483609],[1.3868414173220178,49.014955905664344],[1.3873497930374479,49.01556446789159]]],[[[1.3994953751539456,49.00837942763372],[1.3964006772855666,49.008164818151506],[1.3902519679267222,49.00898139657736],[1.3900431523717203,49.01016227017572],[1.3890350361179022,49.011645969062506],[1.388517655468268,49.012011359381866],[1.3884861967405109,49.01276329626599],[1.3894015498095695,49.01212381108098],[1.3904278463324435,49.01198144632397],[1.3913875743736217,49.01121256144433],[1.3920582301530495,49.01099727555501],[1.3925042751057346,49.01048727572621],[1.3945525781302803,49.011230380332265],[1.3949772740714708,49.0112028329463],[1.395566329552945,49.01051199100861],[1.3960330049881677,49.01047735381253],[1.3972537510525718,49.00992221989152],[1.3980745048294332,49.009889131804506],[1.3985667409258535,49.00913419900302],[1.3993453592547094,49.0093095605884],[1.3998003496833764,49.0091856726348],[1.4001527376488718,49.00858139153242],[1.3994953751539456,49.00837942763372]]]]},"Pacy Est":{"type":"Polygon","coordinates":[[[1.387011755940642,49.01589649996168],[1.387081970452716,49.01673070385529],[1.3875312627362997,49.01725464641755],[1.3882711608612281,49.01762971636717],[1.388643342093838,49.01895201753767],[1.3898323284361127,49.01979259343514],[1.3902055546295327,49.02064213564191],[1.391033359261475,49.02137363390519],[1.3927201693888638,49.0221537991557],[1.3929124450341193,49.02247390690973],[1.3956737138023176,49.02120199042193],[1.3952965724083175,49.017003085300814],[1.3936670777270848,49.01630502048228],[1.3915602543354506,49.016209954866326],[1.390666467354794,49.015596551648656],[1.390123544632154,49.01576600214802],[1.3892751668090575,49.01567941179695],[1.388527117874851,49.01535014760652],[1.387159903174506,49.01555118491887],[1.387011755940642,49.01589649996168]]]}};

// carte.js — Carte Leaflet avec contours communes
const COMMUNES_INSEE = {
  "Chambray":"27140","Rouvray":"27501","Houlbec-Cocherel":"27343","Ménilles":"27397","Menilles":"27397",
  "Douains":"27203","Saint-Vincent-des-Bois":"27612","La Heunière":"27336","La Heuniere":"27336",
  "Caillouet-Orgeville":"27123","Boncourt":"27081","Vaux-sur-Eure":"27674","Jouy-sur-Eure":"27358",
  "Fontaine-sous-Jouy":"27254","Le Plessis-Hébert":"27465","Le Plessis-Hebert":"27465",
  "Le Cormier":"27171","Boisset-les-Prévanches":"27076","Boisset-les-Prevanches":"27076",
  "Mérey":"27400","Merey":"27400","Fains":"27231","Hécourt":"27326","Hecourt":"27326",
  "Breuilpont":"27114","Neuilly":"27429","Aigleville":"27004","Chaignes":"27136",
  "Croisy-sur-Eure":"27190","Villegats":"27689","Pacy-sur-Eure":"27448",
  "Hardencourt-Cocherel":"27312","Saint-Aquilin-de-Pacy":"27448","Gadencourt":"27273"
};
const COULEUR_STATUT = { libre:"#9CA3AF", affecte:"#3B82F6", en_cours:"#EAB308", termine:"#22C55E" };
export const PALETTE_EQUIPES = [
  "#EF4444","#F97316","#EAB308","#84CC16","#22C55E","#10B981","#14B8A6","#06B6D4","#0EA5E9","#3B82F6",
  "#6366F1","#8B5CF6","#A855F7","#D946EF","#EC4899","#F43F5E","#B91C1C","#C2410C","#A16207","#4D7C0F",
  "#15803D","#047857","#0F766E","#0E7490","#0369A1","#1D4ED8","#4338CA","#6D28D9","#7E22CE","#A21CAF",
  "#BE185D","#9F1239","#7C2D12","#854D0E","#3F6212","#166534","#065F46","#155E75","#1E3A8A","#312E81"
];
function getCouleurEquipe(equipeId, toutesLesEquipes) {
  if (!equipeId) return COULEUR_STATUT.libre;
  const ids = toutesLesEquipes.map(e=>e.id).sort();
  const idx = ids.indexOf(equipeId);
  return PALETTE_EQUIPES[idx%PALETTE_EQUIPES.length];
}
const _contourCache = {};

// ── Turf.js pour le calcul d'enveloppe convexe ──
let _turfLoading = null;
function chargerTurf() {
  if (window.turf) return Promise.resolve();
  if (_turfLoading) return _turfLoading;
  _turfLoading = new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/@turf/turf@6/turf.min.js";
    s.onload = () => res();
    s.onerror = () => rej(new Error("Turf.js indisponible"));
    document.head.appendChild(s);
  });
  return _turfLoading;
}

// ── Géocodage des rues via l'API Adresse (BAN) ──
const _geocodeCache = {};

// Centre approximatif de la zone couverte (Pacy-sur-Eure)
const CENTRE_ZONE = [1.383, 49.016]; // [lon, lat]
const RAYON_MAX_KM = 25;             // au-delà, on rejette le point (erreur de géocodage)

function distanceKm(a, b) {
  const R = 6371, toRad = x => x * Math.PI / 180;
  const dLat = toRad(b[1]-a[1]), dLon = toRad(b[0]-a[0]);
  const s = Math.sin(dLat/2)**2 + Math.cos(toRad(a[1]))*Math.cos(toRad(b[1]))*Math.sin(dLon/2)**2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

async function geocoderRue(rue, commune) {
  const key = `${rue}|${commune}`;
  if (_geocodeCache[key] !== undefined) return _geocodeCache[key];
  try {
    const q = encodeURIComponent(`${rue} ${commune}`);
    // API Géoplateforme (remplace api-adresse.data.gouv.fr, décommissionnée en janvier 2026)
    const url = `https://data.geopf.fr/geocodage/search?q=${q}&limit=1&lat=${CENTRE_ZONE[1]}&lon=${CENTRE_ZONE[0]}`;
    const res = await fetch(url);
    if (!res.ok) { _geocodeCache[key] = null; return null; }
    const data = await res.json();
    const f = data.features?.[0];
    if (!f) { _geocodeCache[key] = null; return null; }
    const coords = f.geometry?.coordinates;
    // Rejeter les résultats manifestement hors zone (mauvais géocodage)
    if (!coords || distanceKm(CENTRE_ZONE, coords) > RAYON_MAX_KM) {
      _geocodeCache[key] = null; return null;
    }
    _geocodeCache[key] = coords;
    return coords;
  } catch (e) {
    _geocodeCache[key] = null;
    return null;
  }
}

// ── Zone approximative = enveloppe convexe autour des rues géocodées ──
const SURFACE_MAX_KM2 = 60; // au-delà, la zone est jugée aberrante

async function calculerZoneApproximative(rues, commune) {
  if (!rues || rues.length === 0) return null;
  try { await chargerTurf(); } catch(e) { return null; }

  const points = [];
  const echantillon = rues.slice(0, 25); // limite pour ne pas saturer l'API

  for (const rue of echantillon) {
    const coords = await geocoderRue(rue, commune);
    if (coords) points.push(coords);
    // Petite pause pour éviter les 504 / rate-limit de l'API
    await new Promise(r => setTimeout(r, 30));
  }

  // Il faut assez de points fiables, sinon on retombe sur le contour communal
  if (points.length < 4) return null;

  try {
    const fc = turf.featureCollection(points.map(p => turf.point(p)));

    // Enveloppe CONCAVE : épouse la forme réelle des rues, réduit fortement
    // les chevauchements entre secteurs voisins (contrairement à l'enveloppe convexe).
    // maxEdge = longueur max d'une arête en km ; si trop petit, turf renvoie null,
    // on réessaie donc en élargissant progressivement.
    let hull = null;
    for (const maxEdge of [1.2, 1.8, 2.5]) {
      try {
        hull = turf.concave(fc, { maxEdge, units: "kilometers" });
        if (hull) break;
      } catch(e) { /* on tente la valeur suivante */ }
    }
    // Dernier recours : enveloppe convexe
    if (!hull) hull = turf.convex(fc);
    if (!hull) return null;

    // Buffer réduit (60 m au lieu de 120) pour limiter les recouvrements
    const zone = turf.buffer(hull, 0.10, { units:"kilometers" }) || hull;

    // Garde-fou : si la zone calculée est démesurée, on la rejette
    const aire = turf.area(zone) / 1e6; // m² → km²
    if (aire > SURFACE_MAX_KM2) {
      console.warn(`Zone rejetée (${Math.round(aire)} km²) pour ${commune}`);
      return null;
    }
    return zone;
  } catch (e) {
    return null;
  }
}

// ── Zone d'un secteur construite à partir des adresses réelles de ses rues ──
// (base d'adresses embarquée : aucun appel réseau, et les zones épousent les
// rues du secteur au lieu d'une enveloppe tirée entre quelques points)
async function zoneDepuisAdresses(secteur) {
  const pts = pointsSecteur(secteur);
  if (pts.length < 3) return null;
  try { await chargerTurf(); } catch(e) { return null; }
  try {
    const fc = turf.featureCollection(pts.map(p => turf.point(p)));
    let hull = null;
    for (const maxEdge of [0.25, 0.4, 0.7, 1.2]) {
      try { hull = turf.concave(fc, { maxEdge, units: "kilometers" }); if (hull) break; } catch(e) {}
    }
    if (!hull) { try { hull = turf.convex(fc); } catch(e) {} }
    if (!hull) return null;
    return turf.buffer(hull, 0.03, { units: "kilometers" }) || hull;
  } catch(e) { return null; }
}

// Contour officiel d'une commune. Les contours ne changent pas : on les garde dans le
// navigateur, et on ne dépend du service public (geo.api.gouv.fr) qu'à la première visite.
// Un service en panne (504) ne doit ni bloquer la carte, ni être réinterrogé en boucle.
const _contourEchecs = {};
async function fetchContourCommune(codeInsee) {
  if (_contourCache[codeInsee]) return _contourCache[codeInsee];
  if (_contourEchecs[codeInsee]) return null;
  const cle = "agnyra_contour_" + codeInsee;
  try {
    const stocke = localStorage.getItem(cle);
    if (stocke) { const gj = JSON.parse(stocke); _contourCache[codeInsee] = gj; return gj; }
  } catch(e) { /* stockage indisponible : on interroge le service */ }
  for (let essai = 0; essai < 2; essai++) {
    const ctrl = new AbortController();
    const minuteur = setTimeout(() => ctrl.abort(), 6000);
    try {
      const res = await fetch(`https://geo.api.gouv.fr/communes/${codeInsee}?format=geojson&geometry=contour`, { signal: ctrl.signal });
      if (res.ok) {
        const geojson = await res.json();
        _contourCache[codeInsee] = geojson;
        try { localStorage.setItem(cle, JSON.stringify(geojson)); } catch(e) { /* quota : sans importance */ }
        return geojson;
      }
    } catch(e) { /* panne ou délai dépassé : on retente une fois */ }
    finally { clearTimeout(minuteur); }
    await new Promise(r => setTimeout(r, 400));
  }
  _contourEchecs[codeInsee] = true;
  return null;
}
let _leafletLoading=null;
function chargerLeaflet() {
  if (window.L) return Promise.resolve();
  if (_leafletLoading) return _leafletLoading;
  _leafletLoading = new Promise((res,rej)=>{
    const css=document.createElement("link"); css.rel="stylesheet"; css.href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css"; document.head.appendChild(css);
    const s=document.createElement("script"); s.src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"; s.onload=()=>res(); s.onerror=()=>rej(new Error("Leaflet indisponible")); document.head.appendChild(s);
  });
  return _leafletLoading;
}
export async function initCarte(containerId, options={}) {
  await chargerLeaflet();
  const map = L.map(containerId, { center:options.center||[49.029,1.398], zoom:options.zoom||11, scrollWheelZoom:options.scrollWheelZoom!==false });
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution:'© OpenStreetMap contributors', maxZoom:19 }).addTo(map);
  return map;
}
// ── Ce que l'équipier a saisi sur une adresse, vu sur son point ──
// Tant qu'elle n'est pas visitée, l'adresse est un point de la couleur de son secteur. Dès qu'un passage est saisi, le rond
// perd cette couleur (blanc neutre) et ne garde qu'une CROIX de la couleur du statut. Même palette que la grille des
// numéros de l'équipier (saisie rapide par rue). Inhabitée = point vide (blanc, contour du secteur).
export const COULEURS_STATUT_NUM = {
  don:     { bg: "#16A34A", label: "Don" },
  offert:  { bg: "#2563EB", label: "Offert" },
  refuse:  { bg: "#EF4444", label: "Refus" },
  absent:  { bg: "#EAB308", label: "Absent" },
  sans_reponse: { bg: "#6B7280", label: "Sans réponse" },
  relance: { bg: "#F97316", label: "À relancer" }
};
// Point d'adresse : un cercle (rendu canvas) qui, quand `_croix` est renseignée, porte une croix de cette couleur.
// Défini à la première utilisation : Leaflet n'est chargé qu'à l'ouverture d'une carte.
let _PointAdresse = null;
function creerPoint(latlng, options) {
  if (!_PointAdresse) {
    _PointAdresse = L.CircleMarker.extend({
      _updatePath() {
        this._renderer._updateCircle(this);
        const r = this._renderer, ctx = r._ctx;
        if (!this._croix || !ctx || !r._drawing || this._empty()) return;
        const p = this._point, k = Math.max(this._radius * 0.5, 1.2), w = Math.max(this._radius * 0.42, 1.5);
        ctx.save();
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x - k, p.y - k); ctx.lineTo(p.x + k, p.y + k);
        ctx.moveTo(p.x + k, p.y - k); ctx.lineTo(p.x - k, p.y + k);
        ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = w + 1.2; ctx.stroke();   // liseré blanc : croix lisible sur toute couleur de secteur
        ctx.strokeStyle = this._croix; ctx.lineWidth = w; ctx.stroke();
        ctx.restore();
      }
    });
  }
  return new _PointAdresse(latlng, options);
}
function styleEtat(statut, couleurSecteur) {
  const c = COULEURS_STATUT_NUM[statut];
  // saisi : le rond perd la couleur de son secteur (blanc neutre, fin contour gris) et ne garde que la croix de couleur ;
  // un peu plus gros pour que la croix reste lisible
  if (c) return { fillColor: "#FFFFFF", color: "#94A3B8", weight: 1, fillOpacity: 0.97, facteur: 1.8, croix: c.bg };
  if (statut === "inhabitee") return { fillColor: "#FFFFFF", color: couleurSecteur, weight: 1.5, fillOpacity: 0.9, facteur: 0.95, croix: null };
  return { fillColor: couleurSecteur, color: "#FFFFFF", weight: 1, fillOpacity: 0.8, facteur: 1, croix: null };
}
function libelleEtat(statut) {
  return COULEURS_STATUT_NUM[statut]?.label || (statut === "inhabitee" ? "Inhabitée" : "Pas encore visitée");
}
// Applique l'état d'une adresse à son point (croix, contour, taille). `rayon` : rayon de base au zoom courant.
function appliquerEtat(m, etat, rayon) {
  const st = styleEtat(etat.statut, m._couleurSecteur);
  m._etat = etat; m._facteur = st.facteur; m._croix = st.croix;
  m.setStyle({ color: st.color, weight: st.weight, fillColor: st.fillColor, fillOpacity: st.fillOpacity });   // redessine le point
  m.setRadius(rayon * st.facteur);
  if (m._croix && m._map) m.bringToFront();     // point déjà sur la carte (saisie en direct) : au-dessus de ses voisins
}
// Contenu de la fenêtre d'un point : adresse, état, et pour un passage saisi le montant et l'équipe.
function popupAdresse(m, entete = "") {
  const a = m._adresse, etat = m._etat || { statut: null }, p = etat.passage;
  const c = COULEURS_STATUT_NUM[etat.statut]?.bg || "#6B7280";
  const signe = COULEURS_STATUT_NUM[etat.statut] ? "✕" : etat.statut === "inhabitee" ? "○" : "●";
  let detail = "";
  if (p && etat.statut === "don") detail = ` · ${Number(p.montant || 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
  if (p && p.equipeNom) detail += `<br><span style="color:#666">👥 ${esc(p.equipeNom)}</span>`;
  return `<div style="font-family:Inter,sans-serif;min-width:160px;"><strong>${esc(a.numero)} ${esc(a.rue)}</strong><br>`
    + `<span style="color:${esc(c)};font-weight:700">${signe} ${esc(libelleEtat(etat.statut))}</span>${detail}`
    + (entete ? `<hr style="border:0;border-top:1px solid #E5E7EB;margin:8px 0">${entete}` : "") + `</div>`;
}
// Pastille de légende : un point (couleur « secteur » neutre) avec la croix du statut, ou vide (inhabitée), ou plein sans croix.
export function pastilleLegende(type, couleur) {
  const svg = corps => `<svg class="legend-pastille" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">${corps}</svg>`;
  // saisi : rond blanc (plus de couleur de secteur) + croix de la couleur du statut
  if (type === "croix") return svg(`<circle cx="8" cy="8" r="7" fill="#fff" stroke="#94A3B8" stroke-width="1.2"/><path d="M5.2 5.2l5.6 5.6M10.8 5.2l-5.6 5.6" stroke="${couleur}" stroke-width="2.2" stroke-linecap="round" fill="none"/>`);
  if (type === "vide") return svg(`<circle cx="8" cy="8" r="6.6" fill="#fff" stroke="#94A3B8" stroke-width="1.6"/>`);
  return svg(`<circle cx="8" cy="8" r="7.2" fill="#94A3B8" stroke="#fff" stroke-width="1"/>`);   // pas encore visitée : couleur du secteur
}

// Taille des points d'adresse selon le zoom : trop gros de loin, ils fusionnent en taches
// de couleur ; de près, ils doivent rester faciles à toucher.
const rayonPoint = z => z <= 9 ? 1.8 : z === 10 ? 2.4 : z === 11 ? 3.2 : z === 12 ? 3.8 : 4.5;
function ajusterRayonPoints(map) {
  const r = rayonPoint(map.getZoom());
  (map._pointsAdresses || []).forEach(m => m.setRadius(r * (m._facteur || 1)));
}
// En dessous de ce zoom, les adresses d'une commune ne se distinguent plus à l'écran.
const ZOOM_MIN_VUE_INITIALE = 11;

export async function afficherSecteursSurCarte(map, secteurs, equipes=[], passages=[], { conserverVue=false } = {}) {
  const layers=[], bounds=[], points=[];
  const rendu = L.canvas({ padding: 0.5 }); // des centaines d'adresses : rendu canvas
  const rayon0 = rayonPoint(map.getZoom());

  // Repérer les communes découpées en plusieurs secteurs : elles seules ont
  // besoin d'un géocodage par rues (sinon les contours se superposeraient).
  const nbParCommune = {};
  // Compté par base d'adresses : Saint-Aquilin-de-Pacy se rend comme Pacy (mêmes adresses).
  const baseDe = s => cleBaseCommune(s.commune);
  secteurs.forEach(s => { nbParCommune[baseDe(s)] = (nbParCommune[baseDe(s)]||0) + 1; });

  // Zones issues des adresses réelles, pour tous les secteurs sans polygone précalculé
  // (communes découpées ou non : même rendu partout). Les petits secteurs d'une même
  // commune sont tracés d'abord et les plus grands se creusent autour d'eux : aucune zone
  // n'en recouvre une autre.
  const zonesAdresses = new Map();
  const parCommuneZ = {};
  secteurs.forEach(s => {
    if (!POLYGONES_SECTEURS[s.nom] && s.rues && s.rues.length > 0) {
      (parCommuneZ[baseDe(s)] = parCommuneZ[baseDe(s)] || []).push(s);
    }
  });
  for (const liste of Object.values(parCommuneZ)) {
    const tries = liste.map(s => ({ s, n: pointsSecteur(s).length })).filter(x => x.n >= 3).sort((a, b) => a.n - b.n);
    const faits = [];
    for (const { s } of tries) {
      let zone = await zoneDepuisAdresses(s);
      if (!zone) continue;
      for (const prev of faits) { try { zone = turf.difference(zone, prev) || zone; } catch(e) {} }
      faits.push(zone);
      zonesAdresses.set(s.id, { type: "Feature", geometry: zone.geometry, properties: {} });
    }
  }

  // Toutes les adresses de la base qu'aucun secteur ne couvre sont dessinées en gris
  // (sous les points colorés), pour repérer d'un coup d'œil ce qui n'est affecté à personne.
  // Même liste que l'export CSV du tableau de bord (adressesSansSecteur, geoloc.js).
  const sansSecteur = adressesSansSecteur(secteurs);
  {
    const parCommune = new Map();
    for (const a of sansSecteur) {
      const m = L.circleMarker([a.lat, a.lon], { renderer: rendu, radius: rayon0 * 0.85, color: "#FFFFFF", weight: 0.8, fillColor: "#9CA3AF", fillOpacity: 0.85 })
        .bindPopup(`<strong>${esc(a.numero)} ${esc(a.rue)}</strong><br><span style="color:#666">Aucun secteur</span>`);
      m._sansSecteur = true; m._facteur = 0.85; points.push(m);
      if (!parCommune.has(a.commune)) parCommune.set(a.commune, []);
      parCommune.get(a.commune).push(m);
    }
    for (const marqueurs of parCommune.values()) { const g = L.layerGroup(marqueurs); g.addTo(map); layers.push(g); }
  }
  layers.nbSansSecteur = sansSecteur.length;

  // Contours communaux : dernier recours, uniquement pour un secteur sans aucune adresse connue
  // dans une commune non découpée. Demandés en parallèle : en séquence, un service lent
  // rallongerait d'autant l'affichage de la carte.
  await Promise.all([...new Set(secteurs
    .filter(s => !POLYGONES_SECTEURS[s.nom] && !(nbParCommune[baseDe(s)] > 1) && COMMUNES_INSEE[s.commune] && pointsSecteur(s).length === 0)
    .map(s => COMMUNES_INSEE[s.commune]))].map(code => fetchContourCommune(code)));

  // Passages indexés par adresse : un par secteur, et un par commune (base d'adresses) pour retrouver la
  // principale d'un regroupement « Même boîte que… » qui se trouve dans un autre secteur de la commune.
  const secteurParId = new Map(secteurs.map(s => [s.id, s]));
  const passagesDuSecteur = new Map(), passagesDeLaBase = new Map();
  for (const p of passages || []) {
    const s = p && !p.horsSecteur && p.secteurId ? secteurParId.get(p.secteurId) : null;
    if (!s) continue;
    if (!passagesDuSecteur.has(s.id)) passagesDuSecteur.set(s.id, []);
    passagesDuSecteur.get(s.id).push(p);
    if (!passagesDeLaBase.has(baseDe(s))) passagesDeLaBase.set(baseDe(s), []);
    passagesDeLaBase.get(baseDe(s)).push(p);
  }
  const indexBases = new Map();
  const indexDeLaBase = base => {
    if (!indexBases.has(base)) indexBases.set(base, indexerPassages(base, passagesDeLaBase.get(base)));
    return indexBases.get(base);
  };

  for (const secteur of secteurs) {
    const codeInsee = COMMUNES_INSEE[secteur.commune];
    const communeDecoupee = nbParCommune[baseDe(secteur)] > 1;
    // Une adresse par point du secteur (rien pour un secteur à polygone précalculé ou sans rues)
    const adressesDuSecteur = POLYGONES_SECTEURS[secteur.nom] ? [] : adressesSecteur(secteur);
    const pointsAdresses = adressesDuSecteur.map(a => [a.lon, a.lat]);

    let geojson = null;
    // 1. Polygone précalculé (partition Voronoï, sans chevauchement) — instantané
    if (POLYGONES_SECTEURS[secteur.nom]) {
      geojson = { type: "Feature", geometry: POLYGONES_SECTEURS[secteur.nom], properties: {} };
    }
    // 2. Sinon, zone construite à partir des adresses réelles des rues du secteur
    else if (zonesAdresses.has(secteur.id)) {
      geojson = zonesAdresses.get(secteur.id);
    }
    // 3. Rues absentes de la base d'adresses dans une commune découpée : géocodage à la volée
    else if (!pointsAdresses.length && communeDecoupee && secteur.rues && secteur.rues.length > 0) {
      geojson = await calculerZoneApproximative(secteur.rues, secteur.commune);
    }
    // 4. Ni zone ni adresse connue : dans une commune découpée on ne trace rien (peindre toute la
    //    commune recouvrirait ses voisins) ; sinon, contour communal officiel en dernier recours.
    if (!geojson && !pointsAdresses.length) {
      if (communeDecoupee || !codeInsee) continue;
      geojson = await fetchContourCommune(codeInsee);
      if (!geojson) continue;
    }
    // Priorité à la couleur choisie pour le secteur (Modifier) — repli sur la couleur d'équipe si non définie
    const couleur = secteur.couleur || getCouleurEquipe(secteur.equipeId,equipes);
    // Secteur dont on connaît les adresses : ce sont elles, colorées par secteur, qui le
    // distinguent de ses voisins ; la zone n'est plus qu'un fond léger (même rendu partout).
    const style = pointsAdresses.length
      ? { color: couleur, weight: 1.5, opacity: 0.7, fillColor: couleur,
          fillOpacity: secteur.statut==="termine"?0.22:secteur.statut==="en_cours"?0.18:0.1 }
      : communeDecoupee
      ? { color: couleur, weight: 2.5, opacity: 1,
          fillColor: couleur,
          fillOpacity: secteur.statut==="termine"?0.45:secteur.statut==="en_cours"?0.35:secteur.equipeId?0.25:0.12 }
      : { color: "#FFFFFF", weight: 2, opacity: 0.9,
          fillColor: couleur,
          fillOpacity: secteur.statut==="termine"?0.65:secteur.statut==="en_cours"?0.5:secteur.equipeId?0.4:0.15 };
    const layer = geojson ? L.geoJSON(geojson,{ style }) : null;
    const popupHtml = `<div style="font-family:Inter,sans-serif;min-width:160px;"><strong>${esc(secteur.nom)}</strong><br><span style="color:#666">${esc(secteur.commune)}</span><br>👥 ${esc(secteur.equipNom||'Non affecté')}<br><strong style="color:#16A34A">${Number(secteur.totalCollecte||0).toLocaleString('fr-FR')} €</strong></div>`;
    if (layer) { layer.bindPopup(popupHtml); layer.addTo(map); layers.push(layer); }
    if (pointsAdresses.length) {
      // Un point par adresse, coloré selon ce que l'équipier y a saisi (don, refus, absent…) ; sans saisie,
      // il garde la couleur du secteur. La fenêtre du point (adresse + état) se construit à l'ouverture.
      const etats = etatsAdresses(secteur, adressesDuSecteur, indexerPassages(secteur.commune, passagesDuSecteur.get(secteur.id)), indexDeLaBase(baseDe(secteur)));
      const marqueurs = adressesDuSecteur.map((a, i) => {
        const m = creerPoint([a.lat, a.lon], { renderer: rendu, radius: rayon0 });
        m._adresse = a; m._couleurSecteur = couleur;
        appliquerEtat(m, etats[i], rayon0);
        return m.bindPopup(() => popupAdresse(m, popupHtml));
      });
      points.push(...marqueurs);
      const groupe = L.layerGroup(marqueurs);
      groupe.addTo(map); layers.push(groupe);
    }
    const b = layer ? layer.getBounds() : L.latLngBounds(pointsAdresses.map(([lon, lat]) => [lat, lon]));
    if (b.isValid()) bounds.push(b);
  }
  // `conserverVue` : redessin après une saisie, la vue de l'administrateur (zoom, position) ne bouge pas.
  if (bounds.length>0 && !conserverVue) {
    let ab=bounds[0]; bounds.forEach(b=>{ab=ab.extend(b);});
    map.fitBounds(ab,{padding:[20,20], animate:false});
    // Emprise trop large (un contour communal ou un secteur éloigné) : la vue d'ensemble serait
    // si lointaine que les points fusionneraient. On recentre sur les adresses, à un zoom lisible ;
    // le reste reste accessible en dézoomant.
    if (map.getZoom() < ZOOM_MIN_VUE_INITIALE && points.length) {
      map.setView(L.latLngBounds(points.map(m => m.getLatLng())).getCenter(), ZOOM_MIN_VUE_INITIALE, { animate:false });
    }
  }
  // Les points saisis (avec croix) sont dessinés au-dessus de leurs voisins non visités
  points.forEach(m => { if (m._croix) m.bringToFront(); });
  map._pointsAdresses = points;
  if (!map._zoomPointsLie) { map._zoomPointsLie = true; map.on("zoomend", () => ajusterRayonPoints(map)); }
  ajusterRayonPoints(map);
  return layers;
}
// Recolore les points de la carte d'un secteur (afficherSecteurUnique) d'après les passages saisis. Appelée à chaque
// changement de la liste des passages : seuls les points dont l'état change sont redessinés. Sans effet tant que la
// carte n'est pas prête (afficherSecteurUnique utilise alors les passages les plus récents).
export function majPointsSecteurUnique(map, secteur, passages) {
  const pts = map && map._pointsSecteurUnique;
  if (!pts || !pts.length) return;
  const index = indexerPassages(secteur.commune, passages);
  const etats = etatsAdresses(secteur, pts.map(m => m._adresse), index, index);
  const rayon = 3.5;
  pts.forEach((m, i) => {
    const e = etats[i];
    if (m._etat && m._etat.statut === e.statut && m._etat.passage?.id === e.passage?.id && m._etat.passage?.montant === e.passage?.montant) return;
    appliquerEtat(m, e, rayon);
  });
}
export async function afficherSecteurUnique(map, secteur, passages=[]) {
  const couleur = secteur.couleur || "#E50410";

  // 1. Polygone précalculé du secteur (ancien découpage de Pacy/Ménilles/Saint-Aquilin)
  let geojson = null;
  if (POLYGONES_SECTEURS[secteur.nom]) {
    geojson = { type: "Feature", geometry: POLYGONES_SECTEURS[secteur.nom], properties: {} };
  }

  // 2. Sinon, les adresses réelles des rues du secteur : une zone légère autour
  //    d'elles et un point par adresse. Contrairement au contour communal, cela ne
  //    surligne pas toute la commune quand elle est découpée en plusieurs secteurs.
  if (!geojson) {
    const adresses = adressesSecteur(secteur);
    if (adresses.length >= 3) {
      const groupe = L.featureGroup();
      const zone = await zoneDepuisAdresses(secteur);
      if (zone) L.geoJSON(zone, { style: { color: couleur, weight: 2, fillColor: couleur, fillOpacity: 0.12 } }).addTo(groupe);
      const rendu = L.canvas({ padding: 0.5 });
      // Un point par adresse, coloré selon ce que l'équipe y a saisi ; sans saisie il garde la couleur du secteur.
      const index = indexerPassages(secteur.commune, passages);
      const etats = etatsAdresses(secteur, adresses, index, index);
      map._pointsSecteurUnique = adresses.map((a, i) => {
        const m = creerPoint([a.lat, a.lon], { renderer: rendu, radius: 3.5 });
        m._adresse = a; m._couleurSecteur = couleur;
        appliquerEtat(m, etats[i], 3.5);
        m.bindPopup(() => popupAdresse(m)).addTo(groupe);
        return m;
      });
      groupe.addTo(map);
      map._pointsSecteurUnique.forEach(m => { if (m._croix) m.bringToFront(); });   // les points saisis au-dessus des autres
      const b = groupe.getBounds();
      if (b.isValid()) map.fitBounds(b, { padding: [25, 25] });
      return groupe;
    }
  }

  // 3. Dernier recours : contour communal officiel (secteur sans adresse connue)
  if (!geojson) {
    const codeInsee = COMMUNES_INSEE[secteur.commune];
    if (!codeInsee) return null;
    geojson = await fetchContourCommune(codeInsee);
  }
  if (!geojson) return null;
  const layer=L.geoJSON(geojson,{style:{color:couleur,weight:3,fillColor:couleur,fillOpacity:0.3}});
  layer.addTo(map);
  const bounds=layer.getBounds(); if(bounds.isValid()) map.fitBounds(bounds,{padding:[30,30]});
  return layer;
}

// ── Détection du secteur contenant un point GPS ──────────────────
// Utilise les polygones précalculés (test point-dans-polygone, sans dépendance)
function pointDansPolygone(lon, lat, ring) {
  let dedans = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (((yi > lat) !== (yj > lat)) &&
        (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi)) dedans = !dedans;
  }
  return dedans;
}

function dansGeometrie(lon, lat, geom) {
  if (!geom) return false;
  const polys = geom.type === 'Polygon' ? [geom.coordinates]
              : geom.type === 'MultiPolygon' ? geom.coordinates : [];
  for (const poly of polys) {
    // poly[0] = contour extérieur, poly[1..] = trous
    if (pointDansPolygone(lon, lat, poly[0])) {
      let dansTrou = false;
      for (let k = 1; k < poly.length; k++) {
        if (pointDansPolygone(lon, lat, poly[k])) { dansTrou = true; break; }
      }
      if (!dansTrou) return true;
    }
  }
  return false;
}

// Cherche parmi une liste de secteurs celui qui contient la position
// Retourne { secteur, methode } — methode = 'polygone' | 'adresses' | 'commune' | null
export async function secteurALaPosition(lat, lon, secteurs) {
  // 1. Polygones précalculés (Pacy, Ménilles, Saint-Aquilin) — instantané
  for (const s of secteurs) {
    const geom = POLYGONES_SECTEURS[s.nom];
    if (geom && dansGeometrie(lon, lat, geom)) {
      return { secteur: s, methode: 'polygone' };
    }
  }
  // 2. Adresses réelles des secteurs : le secteur dont une adresse est la plus proche
  //    (à moins de 150 m). Seule méthode fiable quand une commune est découpée.
  const SEUIL_M = 150;
  let meilleur = null, dMin = Infinity;
  const coef = Math.cos(lat * Math.PI / 180);
  for (const s of secteurs) {
    for (const [pLon, pLat] of pointsSecteur(s)) {
      const dx = (pLon - lon) * 111320 * coef, dy = (pLat - lat) * 110540;
      const d = Math.hypot(dx, dy);
      if (d < dMin) { dMin = d; meilleur = s; }
    }
  }
  if (meilleur && dMin <= SEUIL_M) return { secteur: meilleur, methode: 'adresses' };

  // 3. Contours communaux pour les autres secteurs
  const communes = [...new Set(secteurs.map(s => s.commune))];
  for (const commune of communes) {
    const code = COMMUNES_INSEE[commune];
    if (!code) continue;
    const gj = await fetchContourCommune(code);
    if (gj && dansGeometrie(lon, lat, gj.geometry || gj)) {
      // Si plusieurs secteurs partagent cette commune, on ne peut pas trancher
      const candidats = secteurs.filter(s => s.commune === commune);
      if (candidats.length === 1) return { secteur: candidats[0], methode: 'commune' };
      return { secteur: null, methode: 'commune', candidats };
    }
  }
  return { secteur: null, methode: null };
}

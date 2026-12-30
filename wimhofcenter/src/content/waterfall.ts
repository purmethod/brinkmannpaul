import type { Translated } from "@/i18n/locales";
import { VICE_FILM } from "@/content/wim";
/**
 * The magic waterfall: Wodospad Podgórnej, where the Podgórna stream falls into a pool below Śnieżka,
 * in Przesieka. Only what the sources say: National Geographic Polska (2022) for the waterfall itself.
 * That it is the waterfall of Wim's groups and of the VICE film: what Paul knows of the house, and
 * what the Wim Hof Method's own trips to Przesieka say.
 */
export type WaterfallSheet = "waterfall" | "falls" | "cold";

export const waterfallText: Record<WaterfallSheet, { eyebrow: Translated; title: Translated; paragraphs: Translated[] }> = {
  waterfall: {
    eyebrow: { en: "Ice-cold water", de: "Eiskaltes Wasser", es: "Agua helada", fr: "Eau glacée", nl: "IJskoud water", pl: "Lodowata woda", ar: "ماء متجمّد", ru: "Ледяная вода" },
    title: { en: "The magic waterfall", de: "Der magische Wasserfall", es: "La cascada mágica", fr: "La cascade magique", nl: "De magische waterval", pl: "Magiczny wodospad", ar: "الشلال السحري", ru: "Волшебный водопад" },
    paragraphs: [
      {
        en: "On your weekend you walk up to this waterfall and step into its ice-cold water. Wim took his groups here, winter after winter, and VICE filmed them here in 2015.",
        de: "An deinem Wochenende gehst du hinauf zu diesem Wasserfall und steigst in sein eiskaltes Wasser. Hierher brachte Wim seine Gruppen, Winter für Winter, und hier filmte sie VICE 2015.",
        es: "En tu fin de semana subes hasta esta cascada y entras en su agua helada. Aquí traía Wim a sus grupos, invierno tras invierno, y aquí los filmó VICE en 2015.",
        fr: "Pendant ton week-end, tu montes jusqu'à cette cascade et tu entres dans son eau glacée. C'est ici que Wim amenait ses groupes, hiver après hiver, et ici que VICE les a filmés en 2015.",
        nl: "Tijdens jouw weekend loop je naar deze waterval en stap je in het ijskoude water. Hier bracht Wim zijn groepen, winter na winter, en hier filmde VICE hen in 2015.",
        pl: "Podczas swojego weekendu idziesz do tego wodospadu i wchodzisz do jego lodowatej wody. Tu Wim przyprowadzał swoje grupy, zima po zimie, i tu w 2015 roku sfilmowało je VICE.",
        ar: "في عطلتك هنا تمشي إلى هذا الشلال وتدخل ماءه المثلّج. إلى هنا كان ويم يأتي بمجموعاته، شتاءً بعد شتاء، وهنا صوّرتهم VICE في عام 2015.",
        ru: "В свои выходные вы поднимаетесь к этому водопаду и входите в его ледяную воду. Сюда Вим приводил свои группы, зима за зимой, и здесь их снимал VICE в 2015 году.",
      },
      {
        en: "It lies below Śnieżka, in the village of Przesieka: the Podgórna stream falls over three steps of rock into a pool. The Poles call it Wodospad Podgórnej.",
        de: "Er liegt unterhalb der Schneekoppe, im Dorf Przesieka: Der Bach Podgórna stürzt über drei Felsstufen in ein Becken. Die Polen nennen ihn Wodospad Podgórnej.",
        es: "Está bajo el Śnieżka, en el pueblo de Przesieka: el arroyo Podgórna cae por tres escalones de roca hasta una poza. Los polacos la llaman Wodospad Podgórnej.",
        fr: "Elle se trouve sous le Śnieżka, dans le village de Przesieka : le ruisseau Podgórna tombe sur trois marches de rocher dans un bassin. Les Polonais l'appellent Wodospad Podgórnej.",
        nl: "Hij ligt onder de Śnieżka, in het dorp Przesieka: de beek Podgórna valt over drie rotstreden in een poel. De Polen noemen hem Wodospad Podgórnej.",
        pl: "Leży pod Śnieżką, we wsi Przesieka: potok Podgórna spada po trzech skalnych progach do niecki. To Wodospad Podgórnej.",
        ar: "يقع تحت جبل سنيجكا، في قرية بشيسييكا: ينحدر جدول بودغورنا فوق ثلاث درجات صخرية إلى بركة. ويسمّيه البولنديون Wodospad Podgórnej.",
        ru: "Он находится под Снежкой, в деревне Пшесека: ручей Подгурна падает по трём скальным ступеням в чашу. Поляки называют его Wodospad Podgórnej.",
      },
    ],
  },
  falls: {
    eyebrow: { en: "Three cascades", de: "Drei Kaskaden", es: "Tres cascadas", fr: "Trois cascades", nl: "Drie cascades", pl: "Trzy kaskady", ar: "ثلاثة مساقط", ru: "Три каскада" },
    title: { en: "Ten metres", de: "Zehn Meter", es: "Diez metros", fr: "Dix mètres", nl: "Tien meter", pl: "Dziesięć metrów", ar: "عشرة أمتار", ru: "Десять метров" },
    paragraphs: [
      {
        en: "The water falls about ten metres, over three cascades. At the foot of the lowest it has worn a round basin into the rock.",
        de: "Das Wasser fällt etwa zehn Meter, über drei Kaskaden. Am Fuß der untersten hat es ein rundes Becken in den Fels gegraben.",
        es: "El agua cae unos diez metros, en tres cascadas. Al pie de la más baja ha excavado una poza redonda en la roca.",
        fr: "L'eau tombe d'une dizaine de mètres, en trois cascades. Au pied de la plus basse, elle a creusé un bassin rond dans la roche.",
        nl: "Het water valt zo'n tien meter, over drie cascades. Aan de voet van de laagste heeft het een rond bekken in de rots uitgesleten.",
        pl: "Woda spada z wysokości około dziesięciu metrów, trzema kaskadami. U stóp najniższej wyżłobiła w skale okrągłą nieckę.",
        ar: "يسقط الماء نحو عشرة أمتار، على ثلاثة مساقط. وعند أسفل أدناها حفر في الصخر حوضًا مستديرًا.",
        ru: "Вода падает примерно с десяти метров тремя каскадами. У подножия нижнего она выточила в скале круглую чашу.",
      },
      {
        en: "It is the third-highest waterfall on the Polish side of the Karkonosze. From the little footbridge nearby you see all three cascades at once.",
        de: "Es ist der dritthöchste Wasserfall auf der polnischen Seite des Riesengebirges. Von der kleinen Fußgängerbrücke in der Nähe siehst du alle drei Kaskaden auf einmal.",
        es: "Es la tercera cascada más alta de la parte polaca de los Karkonosze. Desde la pequeña pasarela cercana ves las tres cascadas a la vez.",
        fr: "C'est la troisième plus haute cascade du côté polonais des Karkonosze. Depuis la petite passerelle toute proche, tu vois les trois cascades d'un seul regard.",
        nl: "Het is de op twee na hoogste waterval aan de Poolse kant van het Reuzengebergte. Vanaf het bruggetje vlakbij zie je alle drie de cascades tegelijk.",
        pl: "To trzeci co do wysokości wodospad po polskiej stronie Karkonoszy. Z pobliskiej kładki widzisz wszystkie trzy kaskady naraz.",
        ar: "إنه ثالث أعلى شلال على الجانب البولندي من جبال كاركونوشه. ومن الجسر الصغير القريب ترى مساقطه الثلاثة دفعة واحدة.",
        ru: "Это третий по высоте водопад на польской стороне Карконоше. С маленького пешеходного мостика рядом вы видите сразу все три каскада.",
      },
    ],
  },
  cold: {
    eyebrow: { en: "Step by step", de: "Schritt für Schritt", es: "Paso a paso", fr: "Pas à pas", nl: "Stap voor stap", pl: "Krok po kroku", ar: "خطوة خطوة", ru: "Шаг за шагом" },
    title: { en: "Into the cold", de: "In die Kälte", es: "Hacia el frío", fr: "Dans le froid", nl: "De kou in", pl: "W zimno", ar: "إلى البرد", ru: "В холод" },
    paragraphs: [
      {
        en: "The cold is stronger than your mind. In this water there is no room for thoughts: you are simply here.",
        de: "Die Kälte ist stärker als dein Verstand. In diesem Wasser ist kein Platz für Gedanken: Du bist einfach da.",
        es: "El frío es más fuerte que tu mente. En esta agua no hay sitio para los pensamientos: simplemente estás aquí.",
        fr: "Le froid est plus fort que ton mental. Dans cette eau, il n'y a pas de place pour les pensées : tu es simplement là.",
        nl: "De kou is sterker dan je hoofd. In dit water is geen plaats voor gedachten: je bent er gewoon.",
        pl: "Zimno jest silniejsze niż twój umysł. W tej wodzie nie ma miejsca na myśli: po prostu jesteś.",
        ar: "البرد أقوى من عقلك. في هذا الماء لا مكان للأفكار: أنت هنا وحسب.",
        ru: "Холод сильнее вашего ума. В этой воде нет места мыслям: вы просто здесь.",
      },
      {
        en: "You go in with the instructors of the house, step by step, never alone, for as long as is right for you. In winter the water is close to freezing.",
        de: "Du gehst mit den Instruktoren des Hauses hinein, Schritt für Schritt, nie allein, so lange, wie es für dich richtig ist. Im Winter ist das Wasser nahe am Gefrierpunkt.",
        es: "Entras con los instructores de la casa, paso a paso, nunca a solas, el tiempo que sea adecuado para ti. En invierno el agua está cerca de congelarse.",
        fr: "Tu y entres avec les instructeurs de la maison, pas à pas, jamais sans eux, aussi longtemps que c'est juste pour toi. En hiver, l'eau est proche du gel.",
        nl: "Je gaat erin met de instructeurs van het huis, stap voor stap, nooit alleen, zo lang als goed is voor jou. In de winter is het water bijna bevroren.",
        pl: "Wchodzisz z instruktorami domu, krok po kroku, nigdy w pojedynkę, na tyle długo, ile jest dla ciebie dobre. Zimą woda ma temperaturę bliską zera.",
        ar: "تدخله مع مدرّبي البيت، خطوة خطوة، ولا تكون وحدك أبدًا، وتبقى فيه بقدر ما يناسبك. في الشتاء يكون الماء قريبًا من التجمّد.",
        ru: "Вы входите в неё с инструкторами дома, шаг за шагом, никогда в одиночку, ровно столько, сколько подходит именно вам. Зимой вода почти ледяная.",
      },
      {
        en: "The breathing is never done in or near the water: it can make you faint.",
        de: "Die Atemübung wird nie im oder am Wasser gemacht: Man kann davon ohnmächtig werden.",
        es: "La respiración nunca se hace dentro del agua ni cerca de ella: puede hacer que te desmayes.",
        fr: "La respiration ne se pratique jamais dans l'eau ni près de l'eau : elle peut faire perdre connaissance.",
        nl: "De ademhaling doe je nooit in of bij het water: je kunt er flauw van vallen.",
        pl: "Ćwiczeń oddechowych nigdy nie wykonuje się w wodzie ani przy wodzie: można od nich zemdleć.",
        ar: "لا يُمارَس التنفس أبدًا داخل الماء أو بالقرب منه: فقد يُفقدك الوعي.",
        ru: "Дыхательную практику никогда не выполняют в воде или рядом с ней: от неё можно потерять сознание.",
      },
    ],
  },
};

export const waterfallSources = [
  { label: "National Geographic Polska: the most beautiful waterfalls in Poland (in Polish)", href: "https://www.national-geographic.pl/traveler/artykul/wodospady-w-polsce-12-najpiekniejszych-polskich-wodospadow-gdzie-sie-znajduja" },
  { label: "VICE: The Superhuman World of Wim Hof (film)", href: VICE_FILM },
];

/**
 * Pictures of the waterfall: Paul's own, or with a free licence and its credit. Put the file in
 * /public/media/waterfall and add it here; each becomes a hex that opens large. Until then none.
 */
export const waterfallPhotos: { key: string; src: string; alt: string; credit?: string }[] = [];

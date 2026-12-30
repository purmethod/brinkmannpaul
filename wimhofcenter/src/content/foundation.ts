import type { Translated } from "@/i18n/locales";

/**
 * Behind the hexes of the foundation page: Paul's text, told out and backed. Every figure has its
 * source below it (sources): the Radboud study (PNAS 2014), the brain scans (NeuroImage 2018), the
 * trial in spondyloarthritis (PLoS One 2019), the WHO fact sheet, and the Fuggerei in Augsburg.
 * The aim is said as an aim; nothing here promises a cure.
 */
export type FoundationKey = "about" | "will" | "medicine" | "healing" | "body";

export const foundationText: Record<FoundationKey, Translated[]> = {
  about: [
    {
      en: "For decades Wim Hof did with his body what was thought impossible. In 2014 a university hospital measured it and published it: the nervous system and the immune response can be influenced at will.",
      de: "Jahrzehntelang tat Wim Hof mit seinem Körper, was als unmöglich galt. 2014 hat ein Universitätsklinikum es gemessen und veröffentlicht: Nervensystem und Immunantwort lassen sich willentlich beeinflussen.",
      es: "Durante décadas, Wim Hof hizo con su cuerpo lo que se tenía por imposible. En 2014 un hospital universitario lo midió y lo publicó: el sistema nervioso y la respuesta inmunitaria pueden influirse a voluntad.",
      fr: "Pendant des décennies, Wim Hof a fait avec son corps ce qu'on tenait pour impossible. En 2014, un hôpital universitaire l'a mesuré et publié : le système nerveux et la réponse immunitaire peuvent être influencés par la volonté.",
      nl: "Decennialang deed Wim Hof met zijn lichaam wat voor onmogelijk werd gehouden. In 2014 heeft een universitair medisch centrum het gemeten en gepubliceerd: het zenuwstelsel en de immuunreactie zijn bewust te beïnvloeden.",
      pl: "Przez dziesięciolecia Wim Hof robił ze swoim ciałem to, co uchodziło za niemożliwe. W 2014 roku szpital uniwersytecki to zmierzył i opublikował: na układ nerwowy i odpowiedź immunologiczną można wpływać z własnej woli.",
      ar: "لعقود، فعل ويم هوف بجسده ما كان يُعدّ مستحيلًا. وفي عام 2014 قاسه مستشفى جامعي ونشر النتيجة: يمكن التأثير في الجهاز العصبي والاستجابة المناعية بالإرادة.",
      ru: "Десятилетиями Вим Хоф делал со своим телом то, что считалось невозможным. В 2014 году университетская клиника это измерила и опубликовала: на нервную систему и иммунный ответ можно влиять усилием воли.",
    },
    {
      en: "The Hof Foundation is there so that this does not end with one man. It holds his will and his method for good, it brings the method together with medicine, and with every study it asks one question: what can the body do for itself?",
      de: "Die Hof Stiftung sorgt dafür, dass das nicht mit einem Menschen endet. Sie bewahrt seinen Willen und seine Methode für immer, sie bringt die Methode mit der Medizin zusammen, und mit jeder Studie stellt sie dieselbe Frage: Was kann der Körper selbst?",
      es: "La Fundación Hof existe para que esto no termine con un solo hombre. Guarda su voluntad y su método para siempre, une el método con la medicina y, en cada estudio, hace la misma pregunta: ¿qué puede hacer el cuerpo por sí mismo?",
      fr: "La Fondation Hof existe pour que cela ne s'arrête pas avec un seul homme. Elle garde sa volonté et sa méthode pour toujours, elle réunit la méthode et la médecine, et à chaque étude elle pose la même question : que peut le corps par lui-même ?",
      nl: "De Hof Stichting is er zodat dit niet eindigt met één man. Ze bewaart zijn wil en zijn methode voorgoed, ze brengt de methode samen met de geneeskunde, en bij elk onderzoek stelt ze dezelfde vraag: wat kan het lichaam zelf?",
      pl: "Fundacja Hof istnieje po to, by to nie skończyło się na jednym człowieku. Na zawsze strzeże jego woli i jego metody, łączy metodę z medycyną i przy każdym badaniu zadaje to samo pytanie: co ciało potrafi samo?",
      ar: "وُجدت مؤسسة هوف كي لا ينتهي هذا برجل واحد. فهي تحفظ إرادته وطريقته إلى الأبد، وتجمع بين الطريقة والطب، وتطرح مع كل دراسة السؤال نفسه: ماذا يستطيع الجسم أن يفعل بنفسه؟",
      ru: "Фонд Хоф существует, чтобы это не закончилось на одном человеке. Он навсегда хранит его волю и его метод, соединяет метод с медициной и в каждом исследовании задаёт один и тот же вопрос: что тело может само?",
    },
    {
      en: "Its heart is the Wim Hof Center, the house at the foot of Śnieżka in Poland where it all began. There you can learn it yourself.",
      de: "Ihr Herz ist das Wim Hof Center, das Haus am Fuß der Schneekoppe in Polen, wo alles begann. Dort kannst du es selbst lernen.",
      es: "Su corazón es el Wim Hof Center, la casa al pie del Śnieżka, en Polonia, donde todo empezó. Allí puedes aprenderlo tú.",
      fr: "Son cœur est le Wim Hof Center, la maison au pied du Śnieżka, en Pologne, où tout a commencé. Là, tu peux l'apprendre toi-même.",
      nl: "Haar hart is het Wim Hof Center, het huis aan de voet van de Śnieżka in Polen, waar het allemaal begon. Daar kun je het zelf leren.",
      pl: "Jej sercem jest Wim Hof Center, dom u stóp Śnieżki w Polsce, gdzie wszystko się zaczęło. Tam możesz się tego nauczyć.",
      ar: "قلبها Wim Hof Center، البيت عند سفح جبل سنيجكا في بولندا، حيث بدأ كل شيء. وهناك يمكنك أن تتعلّم ذلك بنفسك.",
      ru: "Сердце фонда бьётся в Wim Hof Center, в доме у подножия Снежки в Польше, где всё началось. Там вы можете научиться этому сами.",
    },
  ],
  will: [
    {
      en: "A company can be sold, a brand bought, a method watered down. A foundation cannot. It belongs to no one: not to heirs, not to investors. It serves only the purpose its founder set down.",
      de: "Eine Firma kann man verkaufen, eine Marke kaufen, eine Methode verwässern. Eine Stiftung nicht. Sie gehört niemandem: keinen Erben, keinen Investoren. Sie dient nur dem Zweck, den ihr Stifter festgelegt hat.",
      es: "Una empresa se puede vender, una marca comprar, un método diluir. Una fundación, no. No pertenece a nadie: ni a herederos ni a inversores. Solo sirve al fin que fijó su fundador.",
      fr: "Une entreprise peut se vendre, une marque s'acheter, une méthode se diluer. Une fondation, non. Elle n'appartient à personne : ni à des héritiers, ni à des investisseurs. Elle ne sert que le but fixé par son fondateur.",
      nl: "Een bedrijf kun je verkopen, een merk kopen, een methode verwateren. Een stichting niet. Ze is van niemand: niet van erfgenamen, niet van investeerders. Ze dient alleen het doel dat haar oprichter heeft vastgelegd.",
      pl: "Firmę można sprzedać, markę kupić, metodę rozwodnić. Fundacji nie. Nie należy do nikogo: ani do spadkobierców, ani do inwestorów. Służy tylko celowi, który ustalił jej fundator.",
      ar: "يمكن بيع شركة، وشراء علامة تجارية، وتمييع طريقة. أما المؤسسة فلا. إنها لا تخص أحدًا: لا ورثة ولا مستثمرين. إنها تخدم فقط الغاية التي حدّدها مؤسسها.",
      ru: "Компанию можно продать, бренд купить, метод размыть. Фонд нельзя. Он не принадлежит никому: ни наследникам, ни инвесторам. Он служит только цели, которую задал его основатель.",
    },
    {
      en: "Wim Hof's will is laid down in the Hof Foundation: what he wants for his method, and the method itself, as he means it. No one can change it. Not even in 500 years.",
      de: "Wim Hofs Wille ist in der Hof Stiftung hinterlegt: was er für seine Methode will, und die Methode selbst, so wie er sie meint. Niemand kann ihn ändern. Auch nicht in 500 Jahren.",
      es: "La voluntad de Wim Hof está depositada en la Fundación Hof: lo que quiere para su método, y el método mismo, tal como él lo entiende. Nadie puede cambiarla. Ni siquiera dentro de 500 años.",
      fr: "La volonté de Wim Hof est déposée dans la Fondation Hof : ce qu'il veut pour sa méthode, et la méthode elle-même, telle qu'il l'entend. Personne ne peut la changer. Pas même dans 500 ans.",
      nl: "De wil van Wim Hof is vastgelegd in de Hof Stichting: wat hij wil voor zijn methode, en de methode zelf, zoals hij haar bedoelt. Niemand kan hem veranderen. Ook niet over 500 jaar.",
      pl: "Wola Wima Hofa jest złożona w Fundacji Hof: to, czego chce dla swojej metody, i sama metoda, tak jak on ją rozumie. Nikt nie może jej zmienić. Nawet za 500 lat.",
      ar: "إرادة ويم هوف مودعة في مؤسسة هوف: ما يريده لطريقته، والطريقة نفسها كما يقصدها. لا يستطيع أحد تغييرها. ولا بعد 500 عام.",
      ru: "Воля Вима Хофа закреплена в Фонде Хоф: чего он хочет для своего метода, и сам метод, таким, каким он его понимает. Никто не может её изменить. Даже через 500 лет.",
    },
    {
      en: "That a foundation can carry a will that long, Augsburg shows. In 1521 Jakob Fugger signed the deed of the Fuggerei, homes for people in need. More than 500 years later people still live there, for the same yearly rent as then: one Rhenish guilder, 0.88 euros.",
      de: "Dass eine Stiftung einen Willen so lange trägt, zeigt Augsburg. 1521 unterschrieb Jakob Fugger die Stiftungsurkunde der Fuggerei, Wohnungen für Bedürftige. Über 500 Jahre später wohnen dort noch immer Menschen, zur selben Jahresmiete wie damals: ein rheinischer Gulden, 0,88 Euro.",
      es: "Que una fundación puede sostener una voluntad tanto tiempo lo muestra Augsburgo. En 1521 Jakob Fugger firmó la escritura de la Fuggerei, viviendas para personas necesitadas. Más de 500 años después allí sigue viviendo gente, por el mismo alquiler anual de entonces: un florín renano, 0,88 euros.",
      fr: "Qu'une fondation puisse porter une volonté aussi longtemps, Augsbourg le montre. En 1521, Jakob Fugger a signé l'acte de fondation de la Fuggerei, des logements pour les personnes dans le besoin. Plus de 500 ans plus tard, on y vit toujours, pour le même loyer annuel qu'alors : un florin rhénan, 0,88 euro.",
      nl: "Dat een stichting een wil zo lang kan dragen, laat Augsburg zien. In 1521 tekende Jakob Fugger de stichtingsakte van de Fuggerei, woningen voor mensen in nood. Ruim 500 jaar later wonen er nog steeds mensen, voor dezelfde jaarhuur als toen: één Rijnlandse gulden, 0,88 euro.",
      pl: "Że fundacja może nieść wolę tak długo, pokazuje Augsburg. W 1521 roku Jakob Fugger podpisał akt fundacyjny Fuggerei, mieszkań dla potrzebujących. Ponad 500 lat później wciąż mieszkają tam ludzie, za ten sam roczny czynsz co wtedy: jednego guldena reńskiego, 0,88 euro.",
      ar: "أن المؤسسة قادرة على حمل إرادة كل هذا الزمن، تُظهره مدينة أوغسبورغ. ففي عام 1521 وقّع ياكوب فوغر وثيقة تأسيس الفوغيراي، مساكن للمحتاجين. وبعد أكثر من 500 عام ما زال الناس يسكنونها بالإيجار السنوي نفسه: غيلدر راينيّ واحد، أي 0.88 يورو.",
      ru: "Что фонд способен нести волю так долго, показывает Аугсбург. В 1521 году Якоб Фуггер подписал учредительный акт Фуггерая, жилья для нуждающихся. Больше 500 лет спустя там по-прежнему живут люди, за ту же годовую плату, что и тогда: один рейнский гульден, 0,88 евро.",
    },
  ],
  medicine: [
    {
      en: "Not against medicine, but with it. The method did not become known through promises, but through measurements.",
      de: "Nicht gegen die Medizin, sondern mit ihr. Bekannt wurde die Methode nicht durch Versprechen, sondern durch Messungen.",
      es: "No contra la medicina, sino con ella. El método no se dio a conocer por promesas, sino por mediciones.",
      fr: "Pas contre la médecine, avec elle. La méthode ne s'est pas fait connaître par des promesses, mais par des mesures.",
      nl: "Niet tegen de geneeskunde, maar ermee. De methode werd niet bekend door beloften, maar door metingen.",
      pl: "Nie przeciw medycynie, lecz razem z nią. Metoda nie stała się znana dzięki obietnicom, lecz dzięki pomiarom.",
      ar: "لا ضد الطب، بل معه. لم تشتهر الطريقة بالوعود، بل بالقياسات.",
      ru: "Не против медицины, а вместе с ней. Метод стал известен не благодаря обещаниям, а благодаря измерениям.",
    },
    {
      en: "In 2014 Radboud University Medical Center in the Netherlands published a study in the scientific journal PNAS. Twelve healthy men trained with Wim, the first four days in Poland: barefoot in the snow, in water at 0 to 1 °C, up a snowy mountain bare-chested at −5 to −12 °C. Then they and twelve untrained men were given a toxin from bacteria that normally brings fever and chills.",
      de: "2014 veröffentlichte das Radboud-Universitätsklinikum in den Niederlanden eine Studie in der Fachzeitschrift PNAS. Zwölf gesunde Männer trainierten mit Wim, die ersten vier Tage in Polen: barfuß im Schnee, in 0 bis 1 °C kaltem Wasser, mit nacktem Oberkörper bei −5 bis −12 °C einen verschneiten Berg hinauf. Dann bekamen sie und zwölf untrainierte Männer ein Gift aus Bakterien, das normalerweise Fieber und Schüttelfrost auslöst.",
      es: "En 2014, el Centro Médico Universitario Radboud, en los Países Bajos, publicó un estudio en la revista científica PNAS. Doce hombres sanos entrenaron con Wim, los cuatro primeros días en Polonia: descalzos en la nieve, en agua de 0 a 1 °C, subiendo una montaña nevada con el torso desnudo a entre −5 y −12 °C. Después, ellos y doce hombres sin entrenar recibieron una toxina de bacterias que normalmente provoca fiebre y escalofríos.",
      fr: "En 2014, le centre médical universitaire Radboud, aux Pays-Bas, a publié une étude dans la revue scientifique PNAS. Douze hommes en bonne santé se sont entraînés avec Wim, les quatre premiers jours en Pologne : pieds nus dans la neige, dans une eau de 0 à 1 °C, torse nu sur une montagne enneigée par −5 à −12 °C. Puis eux et douze hommes non entraînés ont reçu une toxine de bactéries qui provoque normalement fièvre et frissons.",
      nl: "In 2014 publiceerde het Radboudumc in Nijmegen een studie in het wetenschappelijke tijdschrift PNAS. Twaalf gezonde mannen trainden met Wim, de eerste vier dagen in Polen: blootsvoets in de sneeuw, in water van 0 tot 1 °C, met ontbloot bovenlijf een besneeuwde berg op bij −5 tot −12 °C. Daarna kregen zij en twaalf ongetrainde mannen een gif uit bacteriën dat normaal koorts en rillingen geeft.",
      pl: "W 2014 roku Centrum Medyczne Uniwersytetu Radboud w Holandii opublikowało badanie w czasopiśmie naukowym PNAS. Dwunastu zdrowych mężczyzn trenowało z Wimem, pierwsze cztery dni w Polsce: boso na śniegu, w wodzie o temperaturze od 0 do 1 °C, z nagim torsem na ośnieżoną górę przy −5 do −12 °C. Potem oni i dwunastu nietrenujących mężczyzn otrzymali toksynę bakteryjną, która zwykle wywołuje gorączkę i dreszcze.",
      ar: "في عام 2014 نشر المركز الطبي لجامعة رادبود في هولندا دراسة في المجلة العلمية PNAS. تدرّب اثنا عشر رجلًا سليمًا مع ويم، الأيام الأربعة الأولى في بولندا: حفاةً على الثلج، وفي ماء بين 0 و1 درجة مئوية، وصعودًا إلى جبل مكسوّ بالثلج عراة الصدور في برد تحت الصفر بين 5 و12 درجة. ثم أُعطوا هم واثنا عشر رجلًا غير متدرّبين سمًّا من البكتيريا يسبّب عادةً الحمّى والقشعريرة.",
      ru: "В 2014 году Медицинский центр Университета Радбауд в Нидерландах опубликовал исследование в научном журнале PNAS. Двенадцать здоровых мужчин тренировались с Вимом, первые четыре дня в Польше: босиком на снегу, в воде от 0 до 1 °C, с голым торсом на заснеженную гору при температуре от −5 до −12 °C. Затем им и двенадцати нетренированным мужчинам ввели бактериальный токсин, который обычно вызывает жар и озноб.",
    },
    {
      en: "The trained men had more adrenaline, less inflammation in their blood and fewer symptoms. Until then it was thought that no one could influence these defences at will.",
      de: "Die Trainierten hatten mehr Adrenalin, weniger Entzündung im Blut und weniger Beschwerden. Bis dahin glaubte man, dass niemand diese Abwehr mit dem eigenen Willen beeinflussen kann.",
      es: "Los entrenados tuvieron más adrenalina, menos inflamación en la sangre y menos síntomas. Hasta entonces se creía que nadie podía influir a voluntad en estas defensas.",
      fr: "Les hommes entraînés avaient plus d'adrénaline, moins d'inflammation dans le sang et moins de symptômes. Jusque-là, on pensait que personne ne pouvait influencer ces défenses par la volonté.",
      nl: "De getrainde mannen hadden meer adrenaline, minder ontsteking in het bloed en minder klachten. Tot dan toe dacht men dat niemand deze afweer met de wil kon beïnvloeden.",
      pl: "Trenujący mieli więcej adrenaliny, mniejszy stan zapalny we krwi i mniej objawów. Do tej pory uważano, że nikt nie może wpływać na tę obronę siłą woli.",
      ar: "كان لدى المتدرّبين أدرينالين أكثر، والتهاب أقل في الدم، وأعراض أقل. وحتى ذلك الحين كان يُظن أن لا أحد يستطيع التأثير في هذا الدفاع بإرادته.",
      ru: "У тренированных было больше адреналина, меньше воспаления в крови и меньше симптомов. До тех пор считалось, что никто не может влиять на эту защиту усилием воли.",
    },
    {
      en: "That is the foundation's way: research with medicine, measured and published, so that anyone can check it.",
      de: "Das ist der Weg der Stiftung: Forschung mit der Medizin, gemessen und veröffentlicht, sodass jeder es prüfen kann.",
      es: "Ese es el camino de la fundación: investigar con la medicina, medir y publicar, para que cualquiera pueda comprobarlo.",
      fr: "C'est la voie de la fondation : chercher avec la médecine, mesurer et publier, pour que chacun puisse vérifier.",
      nl: "Dat is de weg van de stichting: onderzoek met de geneeskunde, gemeten en gepubliceerd, zodat iedereen het kan controleren.",
      pl: "Taka jest droga fundacji: badania razem z medycyną, zmierzone i opublikowane, tak by każdy mógł je sprawdzić.",
      ar: "هذا هو طريق المؤسسة: بحث مع الطب، مُقاس ومنشور، ليتمكّن أي أحد من التحقق منه.",
      ru: "Таков путь фонда: исследования вместе с медициной, измеренные и опубликованные, чтобы каждый мог проверить.",
    },
  ],
  healing: [
    {
      en: "Medicine is at its strongest when something happens suddenly: an accident, an infection, a heart attack. It struggles more with what stays. Chronic diseases now cause three out of four deaths worldwide.",
      de: "Die Medizin ist am stärksten, wenn etwas plötzlich geschieht: ein Unfall, eine Infektion, ein Herzinfarkt. Schwerer tut sie sich mit dem, was bleibt. Chronische Krankheiten verursachen heute drei von vier Todesfällen weltweit.",
      es: "La medicina es más fuerte cuando algo ocurre de golpe: un accidente, una infección, un infarto. Le cuesta más lo que se queda. Las enfermedades crónicas causan hoy tres de cada cuatro muertes en el mundo.",
      fr: "La médecine est la plus forte quand quelque chose arrive d'un coup : un accident, une infection, un infarctus. Elle peine davantage avec ce qui reste. Les maladies chroniques causent aujourd'hui trois décès sur quatre dans le monde.",
      nl: "De geneeskunde is het sterkst als er iets plotseling gebeurt: een ongeluk, een infectie, een hartaanval. Moeilijker heeft ze het met wat blijft. Chronische ziekten veroorzaken nu drie op de vier sterfgevallen wereldwijd.",
      pl: "Medycyna jest najsilniejsza, gdy coś dzieje się nagle: wypadek, infekcja, zawał serca. Trudniej jej z tym, co zostaje. Choroby przewlekłe odpowiadają dziś za trzy na cztery zgony na świecie.",
      ar: "يكون الطب في أقوى حالاته حين يحدث شيء فجأة: حادث، عدوى، نوبة قلبية. ويصعب عليه أكثر ما يبقى. فالأمراض المزمنة تسبّب اليوم ثلاث وفيات من كل أربع في العالم.",
      ru: "Медицина сильнее всего, когда что-то случается внезапно: авария, инфекция, инфаркт. Труднее ей с тем, что остаётся. Из-за хронических болезней сегодня происходят три из четырёх смертей в мире.",
    },
    {
      en: "Many of them are treated for a lifetime, symptom by symptom. The foundation aims further: to truly heal people, not only to treat their symptoms, and to find out, measured, what the body's own power to heal adds to medical care.",
      de: "Viele davon werden ein Leben lang behandelt, Symptom für Symptom. Die Stiftung will weiter: Menschen wirklich heilen, nicht nur ihre Symptome behandeln, und gemessen herausfinden, was die Selbstheilungskräfte des Körpers zur medizinischen Behandlung beitragen.",
      es: "Muchas se tratan toda la vida, síntoma a síntoma. La fundación quiere ir más lejos: curar de verdad a las personas, no solo tratar sus síntomas, y averiguar, midiendo, qué aporta a la atención médica la capacidad del cuerpo de curarse.",
      fr: "Beaucoup sont traitées toute une vie, symptôme après symptôme. La fondation vise plus loin : guérir vraiment les gens, pas seulement traiter leurs symptômes, et découvrir, mesures à l'appui, ce que la capacité du corps à se guérir apporte aux soins médicaux.",
      nl: "Veel ervan worden een leven lang behandeld, symptoom na symptoom. De stichting wil verder: mensen echt genezen, niet alleen hun symptomen behandelen, en gemeten uitzoeken wat het zelfhelend vermogen van het lichaam toevoegt aan medische zorg.",
      pl: "Wiele z nich leczy się całe życie, objaw po objawie. Fundacja sięga dalej: chce naprawdę uzdrawiać ludzi, a nie tylko leczyć objawy, i sprawdzić w pomiarach, co zdolność ciała do samoleczenia wnosi do opieki medycznej.",
      ar: "كثير منها يُعالَج مدى الحياة، عرضًا بعد عرض. والمؤسسة تطمح إلى أبعد: أن تشفي الناس حقًا لا أن تعالج أعراضهم فقط، وأن تكتشف بالقياس ما تضيفه قدرة الجسم الذاتية على الشفاء إلى الرعاية الطبية.",
      ru: "Многие из них лечат всю жизнь, симптом за симптомом. Фонд целится дальше: по-настоящему исцелять людей, а не только лечить симптомы, и выяснить, с измерениями, что способность тела к самоисцелению добавляет к медицинской помощи.",
    },
    {
      en: "A first sign: in 2019, 24 patients with an inflammatory disease of the spine took part in a study. One group practised the method for eight weeks alongside its treatment, the other waited at first. There were no safety problems. In the group that practised, a marker of inflammation and the activity of the disease went down. A small study. A beginning.",
      de: "Ein erstes Zeichen: 2019 nahmen 24 Patienten mit einer entzündlichen Erkrankung der Wirbelsäule an einer Studie teil. Eine Gruppe übte acht Wochen lang die Methode, zusätzlich zu ihrer Behandlung, die andere wartete zunächst. Es gab keine Sicherheitsprobleme. In der übenden Gruppe sanken ein Entzündungswert und die Aktivität der Krankheit. Eine kleine Studie. Ein Anfang.",
      es: "Una primera señal: en 2019, 24 pacientes con una enfermedad inflamatoria de la columna participaron en un estudio. Un grupo practicó el método ocho semanas además de su tratamiento y el otro esperó primero. No hubo problemas de seguridad. En el grupo que practicó bajaron un valor de inflamación y la actividad de la enfermedad. Un estudio pequeño. Un comienzo.",
      fr: "Un premier signe : en 2019, 24 patients atteints d'une maladie inflammatoire de la colonne vertébrale ont participé à une étude. Un groupe a pratiqué la méthode huit semaines en plus de son traitement, l'autre a d'abord attendu. Aucun problème de sécurité. Dans le groupe qui pratiquait, un marqueur de l'inflammation et l'activité de la maladie ont baissé. Une petite étude. Un début.",
      nl: "Een eerste teken: in 2019 deden 24 patiënten met een ontstekingsziekte van de wervelkolom mee aan een studie. Eén groep oefende acht weken de methode naast de behandeling, de andere wachtte eerst. Er waren geen veiligheidsproblemen. In de groep die oefende daalden een ontstekingswaarde en de activiteit van de ziekte. Een kleine studie. Een begin.",
      pl: "Pierwszy sygnał: w 2019 roku 24 pacjentów z zapalną chorobą kręgosłupa wzięło udział w badaniu. Jedna grupa ćwiczyła metodę przez osiem tygodni obok swojego leczenia, a druga najpierw czekała. Nie było problemów z bezpieczeństwem. W ćwiczącej grupie spadły wskaźnik zapalny i aktywność choroby. Małe badanie. Początek.",
      ar: "علامة أولى: في عام 2019 شارك 24 مريضًا بمرض التهابي في العمود الفقري في دراسة. مارست مجموعة الطريقةَ ثمانية أسابيع إلى جانب علاجها، وانتظرت الأخرى أولًا. لم تظهر مشكلات في السلامة. وفي المجموعة التي مارست انخفض مؤشر الالتهاب ونشاط المرض. دراسة صغيرة. بداية.",
      ru: "Первый знак: в 2019 году 24 пациента с воспалительным заболеванием позвоночника участвовали в исследовании. Одна группа восемь недель практиковала метод в дополнение к лечению, другая сначала ждала. Проблем с безопасностью не было. В практиковавшей группе снизились показатель воспаления и активность болезни. Небольшое исследование. Начало.",
    },
  ],
  body: [
    {
      en: "The body keeps its own pharmacy: adrenaline, endorphins, messengers that calm inflammation. The question is how much of it we can reach ourselves.",
      de: "Der Körper hat seine eigene Apotheke: Adrenalin, Endorphine, Botenstoffe, die Entzündungen dämpfen. Die Frage ist, wie viel davon wir selbst erreichen.",
      es: "El cuerpo tiene su propia farmacia: adrenalina, endorfinas, mensajeros que calman la inflamación. La pregunta es cuánto de ella alcanzamos nosotros mismos.",
      fr: "Le corps a sa propre pharmacie : adrénaline, endorphines, messagers qui apaisent l'inflammation. La question est : jusqu'où pouvons-nous l'atteindre nous-mêmes ?",
      nl: "Het lichaam heeft een eigen apotheek: adrenaline, endorfines, boodschappers die ontsteking dempen. De vraag is hoeveel daarvan we zelf kunnen bereiken.",
      pl: "Ciało ma własną aptekę: adrenalinę, endorfiny, przekaźniki, które wyciszają stan zapalny. Pytanie brzmi, ile z niej możemy sięgnąć sami.",
      ar: "للجسم صيدليته الخاصة: الأدرينالين، والإندورفينات، ونواقل تهدّئ الالتهاب. والسؤال هو: كم منها نستطيع أن نبلغ بأنفسنا؟",
      ru: "У тела есть собственная аптека: адреналин, эндорфины, медиаторы, которые гасят воспаление. Вопрос в том, до какой её части мы можем дотянуться сами.",
    },
    {
      en: "In 2018 researchers at Wayne State University in Detroit put Wim into brain scanners, in a suit that cooled him down and warmed him up again. His answer to the cold came largely from the brain: from the areas for pain control and self-awareness.",
      de: "2018 legten Forscher der Wayne State University in Detroit Wim in Hirnscanner, in einem Anzug, der ihn abkühlte und wieder wärmte. Seine Antwort auf die Kälte kam vor allem aus dem Gehirn: aus den Regionen für Schmerzkontrolle und Selbstwahrnehmung.",
      es: "En 2018, investigadores de la Wayne State University, en Detroit, metieron a Wim en escáneres cerebrales, con un traje que lo enfriaba y lo volvía a calentar. Su respuesta al frío venía sobre todo del cerebro: de las zonas del control del dolor y de la conciencia de uno mismo.",
      fr: "En 2018, des chercheurs de la Wayne State University, à Detroit, ont placé Wim dans des scanners cérébraux, dans une combinaison qui le refroidissait puis le réchauffait. Sa réponse au froid venait surtout du cerveau : des zones du contrôle de la douleur et de la conscience de soi.",
      nl: "In 2018 legden onderzoekers van Wayne State University in Detroit Wim in hersenscanners, in een pak dat hem afkoelde en weer opwarmde. Zijn antwoord op de kou kwam vooral uit de hersenen: uit de gebieden voor pijncontrole en zelfwaarneming.",
      pl: "W 2018 roku badacze z Wayne State University w Detroit umieścili Wima w skanerach mózgu, w kombinezonie, który go schładzał i znów ogrzewał. Jego odpowiedź na zimno pochodziła głównie z mózgu: z obszarów kontroli bólu i samoświadomości.",
      ar: "في عام 2018 وضع باحثون من جامعة واين ستيت في ديترويت ويم في أجهزة مسح الدماغ، مرتديًا بدلة تبرّده ثم تدفئه من جديد. جاءت استجابته للبرد في الغالب من الدماغ: من مناطق التحكم في الألم والوعي بالذات.",
      ru: "В 2018 году исследователи из Университета Уэйна в Детройте поместили Вима в сканеры мозга, в костюме, который охлаждал его и снова согревал. Его ответ на холод шёл в основном из мозга: из областей контроля боли и самоосознания.",
    },
    {
      en: "Self-healing is no article of faith here, but a research question: what can the body do for itself, and how do we measure it?",
      de: "Selbstheilung ist hier kein Glaubenssatz, sondern eine Forschungsfrage: Was kann der Körper selbst, und wie messen wir es?",
      es: "Aquí la autocuración no es un dogma, sino una pregunta de investigación: ¿qué puede hacer el cuerpo por sí mismo, y cómo lo medimos?",
      fr: "Ici, l'autoguérison n'est pas un article de foi, mais une question de recherche : que peut le corps par lui-même, et comment le mesurer ?",
      nl: "Zelfheling is hier geen geloofsartikel, maar een onderzoeksvraag: wat kan het lichaam zelf, en hoe meten we dat?",
      pl: "Samoleczenie nie jest tu dogmatem, lecz pytaniem badawczym: co ciało potrafi samo i jak to zmierzyć?",
      ar: "الشفاء الذاتي هنا ليس عقيدة، بل سؤال بحثي: ماذا يستطيع الجسم أن يفعل بنفسه، وكيف نقيس ذلك؟",
      ru: "Самоисцеление здесь не догма, а исследовательский вопрос: что тело может само и как это измерить?",
    },
  ],
};

const study: Translated = { en: "The study", de: "Die Studie", es: "El estudio", fr: "L'étude", nl: "Het onderzoek", pl: "Badanie", ar: "الدراسة", ru: "Исследование" };
const house: Translated = { en: "The house", de: "Das Haus", es: "La casa", fr: "La maison", nl: "Het huis", pl: "Dom", ar: "البيت", ru: "Дом" };

/** one way on from each text: a page of ours */
export const foundationMore: Partial<Record<FoundationKey, { href: string; label: Translated }>> = {
  about: { href: "/house", label: house },
  medicine: { href: "/science#immune-response-2014", label: study },
  healing: { href: "/science#spondyloarthritis-2019", label: study },
  body: { href: "/science#brain-over-body-2018", label: study },
};

export const foundationSources: Partial<Record<FoundationKey, { label: string; href: string }[]>> = {
  will: [
    { label: "Fuggerei, Augsburg", href: "https://www.fugger.de/en/fuggerei" },
    { label: "Library of Congress", href: "https://blogs.loc.gov/law/2021/08/500-year-anniversary-of-the-fuggerei-the-oldest-social-housing-complex-in-the-world/" },
  ],
  medicine: [{ label: "Kox et al., PNAS 2014", href: "https://doi.org/10.1073/pnas.1322174111" }],
  healing: [
    { label: "WHO, Noncommunicable diseases", href: "https://www.who.int/news-room/fact-sheets/detail/noncommunicable-diseases" },
    { label: "Buijze et al., PLoS One 2019", href: "https://doi.org/10.1371/journal.pone.0225749" },
  ],
  body: [{ label: "Muzik et al., NeuroImage 2018", href: "https://doi.org/10.1016/j.neuroimage.2018.01.067" }],
};

/** a hex that teases the will: the foundation in Augsburg that has kept its word since 1521 */
export const fuggerTease: { eyebrow: Translated; title: Translated } = {
  eyebrow: { en: "Augsburg, 1521", de: "Augsburg, 1521", es: "Augsburgo, 1521", fr: "Augsbourg, 1521", nl: "Augsburg, 1521", pl: "Augsburg, 1521", ar: "أوغسبورغ، 1521", ru: "Аугсбург, 1521" },
  title: { en: "€0.88 a year", de: "0,88 € im Jahr", es: "0,88 € al año", fr: "0,88 € par an", nl: "€ 0,88 per jaar", pl: "0,88 € rocznie", ar: "0.88 يورو في السنة", ru: "0,88 € в год" },
};

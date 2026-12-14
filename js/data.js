// Penki restoranai, jų meniu ir pavyzdiniai atsiliepimai. Kainos eurais.
const restaurants = [
    {
        id: "lt",
        name: "Lietuviška Virtuvė",
        icon: "🥟",
        image: "images/restaurants/lietuviska-virtuve.webp",

        dishes: [
            {
                id: "cepelinai", name: "Cepelinai su mėsa", en: "Meat-filled cepelinai",
                prepMinutes: 18, price: 7.9, image: "images/dishes/lietuviska-virtuve/cepelinai.webp",
                description: {
                    lt: "Bulviniai cepelinai su mėsos įdaru, patiekiami šilti su spirgučiais ir žalumynais.",
                    en: "Potato dumplings with a savoury meat filling, served warm with crispy bacon bits and herbs."
                }
            },
            {
                id: "saltibarsciai", name: "Šaltibarščiai", en: "Cold beetroot soup",
                prepMinutes: 7, price: 4.8, image: "images/dishes/lietuviska-virtuve/saltibarsciai.webp",
                photoFocus: "50% 72%",
                description: {
                    lt: "Šalta burokėlių ir kefyro sriuba su agurkais, krapais ir virtu kiaušiniu. Šalia – virtos bulvės.",
                    en: "Chilled beetroot and kefir soup with cucumber, dill and boiled egg, served with boiled potatoes."
                }
            },
            {
                id: "bulviu-kugelis", name: "Bulvių kugelis", en: "Potato bake",
                prepMinutes: 17, price: 6.5, image: "images/dishes/lietuviska-virtuve/bulviu-kugelis.webp",
                description: {
                    lt: "Orkaitėje keptas tarkuotų bulvių plokštainis su auksine plutele ir šaukštu grietinės.",
                    en: "Oven-baked grated potato pudding with a golden crust and a spoonful of sour cream."
                }
            },
            {
                id: "kibinai", name: "Kibinai (3 vnt.)", en: "Kibinai (3 pcs)",
                prepMinutes: 10, price: 5.9, image: "images/dishes/lietuviska-virtuve/kibinai.webp",
                description: {
                    lt: "Trys auksiniai tešlos pyragėliai su sultingu mėsos įdaru ir traškiu užspaustu krašteliu.",
                    en: "Three golden pastries with a juicy meat filling and crisp crimped edges."
                }
            },
            {
                id: "bulviniai-blynai", name: "Bulviniai blynai", en: "Potato pancakes",
                prepMinutes: 14, price: 6.2, image: "images/dishes/lietuviska-virtuve/bulviniai-blynai.webp",
                description: {
                    lt: "Keptuvėje apskrudinti tarkuotų bulvių blynai, patiekiami su grietine.",
                    en: "Pan-fried grated potato pancakes with crisp edges, served with sour cream."
                }
            }
        ]
    },
    {
        id: "pizza",
        name: "Pizza Corner",
        icon: "🍕",
        image: "images/restaurants/pizza-corner.webp",

        dishes: [
            {
                id: "margarita", name: "Pica Margarita", en: "Margherita pizza",
                prepMinutes: 16, price: 9.5, image: "images/dishes/pizza-corner/margarita.webp",
                description: {
                    lt: "Klasikinė pica su pomidorų padažu, lydyta mocarela ir šviežiais bazilikais.",
                    en: "Classic pizza with tomato sauce, melted mozzarella and fresh basil."
                }
            },
            {
                id: "pepperoni", name: "Pica Pepperoni", en: "Pepperoni pizza",
                prepMinutes: 18, price: 10.9, image: "images/dishes/pizza-corner/pepperoni.webp",
                description: {
                    lt: "Pica su pomidorų padažu, lydytu sūriu ir pikantiškomis peperoni dešros riekelėmis.",
                    en: "Pizza with tomato sauce, melted cheese and slices of spicy pepperoni."
                }
            },
            {
                id: "keturi-suriai", name: "Pica Keturi sūriai", en: "Four cheese pizza",
                prepMinutes: 19, price: 11.5, image: "images/dishes/pizza-corner/keturi-suriai.webp",
                description: {
                    lt: "Sodri pica su keturių lydytų sūrių deriniu ir auksiniu, traškiu krašteliu.",
                    en: "A rich four-cheese pizza with a crisp, golden crust."
                }
            },
            {
                id: "hawaii", name: "Pica Hawaii", en: "Hawaiian pizza",
                prepMinutes: 18, price: 10.5, image: "images/dishes/pizza-corner/hawaii.webp",
                description: {
                    lt: "Saldžiarūgštės ananasų skiltelės, kumpis ir lydytas sūris ant pomidorų padažu padengto picos pagrindo.",
                    en: "Sweet-tangy pineapple, ham and melted cheese on a tomato-based pizza."
                }
            },
            {
                id: "calzone", name: "Calzone", en: "Calzone",
                prepMinutes: 22, price: 9.9, image: "images/dishes/pizza-corner/calzone.webp",
                photoFocus: "50% 56%",
                description: {
                    lt: "Orkaitėje kepta perlenkta pica su kumpiu ir lydytu sūriu. Tešla išorėje traški, o įdaras minkštas.",
                    en: "Oven-baked folded pizza with ham and melted cheese, with a crisp crust and a soft filling."
                }
            }
        ]
    },
    {
        id: "burger",
        name: "Burger House",
        icon: "🍔",
        image: "images/restaurants/burger-house.webp",

        dishes: [
            {
                id: "klasikinis-burgeris", name: "Klasikinis burgeris", en: "Classic burger",
                prepMinutes: 12, price: 7.5, image: "images/dishes/burger-house/klasikinis-burgeris.webp",
                description: {
                    lt: "Jautienos paplotėlis, salotos, pomidorai ir lydytas sūris skrudintoje sezamų bandelėje.",
                    en: "A beef patty, lettuce, tomato and melted cheese in a toasted sesame bun."
                }
            },
            {
                id: "surio-burgeris", name: "Sūrio burgeris", en: "Cheeseburger",
                prepMinutes: 13, price: 8.2, image: "images/dishes/burger-house/surio-burgeris.webp",
                photoFocus: "50% 56%",
                description: {
                    lt: "Jautienos paplotėliai su gausiu lydyto sūrio sluoksniu ir kreminiu padažu sezamų bandelėje.",
                    en: "Beef patties layered with generous melted cheese and creamy sauce in a sesame bun."
                }
            },
            {
                id: "bekono-burgeris", name: "Bekono burgeris", en: "Bacon burger",
                prepMinutes: 15, price: 8.9, image: "images/dishes/burger-house/bekono-burgeris.webp",
                photoFocus: "50% 57%",
                description: {
                    lt: "Jautienos paplotėlis su traškiu bekonu, lydytu sūriu ir raudonaisiais svogūnais minkštoje bandelėje.",
                    en: "A beef patty with crispy bacon, melted cheese and red onion in a soft bun."
                }
            },
            {
                id: "vistienos-burgeris", name: "Vištienos burgeris", en: "Chicken burger",
                prepMinutes: 16, price: 7.9, image: "images/dishes/burger-house/vistienos-burgeris.webp",
                photoFocus: "50% 57%",
                description: {
                    lt: "Traški vištiena su salotomis, lydytu sūriu ir kreminiu padažu sezamų bandelėje.",
                    en: "Crispy chicken with lettuce, melted cheese and creamy sauce in a sesame bun."
                }
            },
            {
                id: "veggie-burgeris", name: "Veggie burgeris", en: "Veggie burger",
                prepMinutes: 12, price: 7.8, image: "images/dishes/burger-house/veggie-burgeris.webp",
                description: {
                    lt: "Daržovių burgeris su salotomis, pomidorais, svogūnais ir padažu minkštoje bandelėje.",
                    en: "A veggie burger with lettuce, tomato, onion and sauce in a soft bun."
                }
            }
        ]
    },
    {
        id: "sushi",
        name: "Sushi Point",
        icon: "🍣",
        image: "images/restaurants/sushi-point.webp",

        dishes: [
            {
                id: "susi-rinkinys", name: "Suši rinkinys", en: "Sushi platter",
                prepMinutes: 24, price: 12.9, image: "images/dishes/sushi-point/susi-rinkinys.webp",
                description: {
                    lt: "Įvairių sušių rinkinys su ritinėliais ir nigiri. Tinka keliems skoniams paragauti.",
                    en: "An assorted sushi platter with rolls and nigiri, ideal for trying several flavours."
                }
            },
            {
                id: "kalifornijos-ritiniai", name: "Kalifornijos ritiniai", en: "California rolls",
                prepMinutes: 16, price: 9.9, image: "images/dishes/sushi-point/kalifornijos-ritiniai.webp",
                photoFocus: "50% 55%",
                description: {
                    lt: "Ryžių ritinėliai su avokadu, agurku ir krabų skonio įdaru, apibarstyti sezamais.",
                    en: "Rice rolls with avocado, cucumber and a crab-style filling, finished with sesame seeds."
                }
            },
            {
                id: "lasisos-burgeris", name: "Lašišos burgeris", en: "Salmon burger",
                prepMinutes: 17, price: 8.5, image: "images/dishes/sushi-point/lasisos-burgeris.webp",
                photoFocus: "50% 53%",
                description: {
                    lt: "Traški lašiša minkštoje bandelėje su salotomis, sūriu ir kreminiu padažu. Šalia – bulvytės ir citrina.",
                    en: "Crispy salmon in a soft bun with lettuce, cheese and creamy sauce, served with fries and lemon."
                }
            },
            {
                id: "miso-sriuba", name: "Miso sriuba", en: "Miso soup",
                prepMinutes: 8, price: 3.9, image: "images/dishes/sushi-point/miso-sriuba.webp",
                photoFocus: "50% 69%",
                description: {
                    lt: "Šiltas miso sultinys su tofu kubeliais, grybais ir svogūnų laiškais.",
                    en: "Warm miso broth with cubes of tofu, mushrooms and spring onion."
                }
            },
            {
                id: "edamame", name: "Edamame", en: "Edamame",
                prepMinutes: 7, price: 4.2, image: "images/dishes/sushi-point/edamame.webp",
                description: {
                    lt: "Šiltos žaliosios sojų pupelės ankštyse, pagardintos sezamais. Valgomos išlukštentos.",
                    en: "Warm green soybeans served in their pods and topped with sesame. Pop the beans out to eat."
                }
            }
        ]
    },
    {
        id: "green",
        name: "Green Bite",
        icon: "🥗",
        image: "images/restaurants/green-bite.webp",

        dishes: [
            {
                id: "cezario-salotos", name: "Cezario salotos", en: "Caesar salad",
                prepMinutes: 10, price: 7.2, image: "images/dishes/green-bite/cezario-salotos.webp",
                description: {
                    lt: "Traškios salotos su kepta vištiena, skrebučiais, kietuoju sūriu ir kreminiu Cezario padažu.",
                    en: "Crisp lettuce with grilled chicken, croutons, hard cheese and creamy Caesar dressing."
                }
            },
            {
                id: "veganiskas-bowl", name: "Veganiškas bowl", en: "Vegan bowl",
                prepMinutes: 12, price: 8.9, image: "images/dishes/green-bite/veganiskas-bowl.webp",
                description: {
                    lt: "Dubuo su avokadu, agurkais, brokoliais, edamame pupelėmis ir grūdais.",
                    en: "A bowl of avocado, cucumber, broccoli, edamame and grains."
                }
            },
            {
                id: "humusas", name: "Humusas su daržovėmis", en: "Hummus and vegetables",
                prepMinutes: 8, price: 5.5, image: "images/dishes/green-bite/humusas.webp",
                photoFocus: "50% 55%",
                description: {
                    lt: "Kreminė avinžirnių užtepėlė su alyvuogių aliejumi ir traškiomis daržovių lazdelėmis.",
                    en: "Creamy chickpea hummus with olive oil and crunchy vegetable sticks."
                }
            },
            {
                id: "zaliasis-smoothie", name: "Žaliasis smoothie", en: "Green smoothie",
                prepMinutes: 5, price: 4.5, image: "images/dishes/green-bite/zaliasis-smoothie.webp",
                description: {
                    lt: "Tirštas žaliasis kokteilis iš špinatų, bananų ir kivių.",
                    en: "A thick green smoothie blended with spinach, banana and kiwi."
                }
            },
            {
                id: "veganiskas-wrap", name: "Veganiškas wrap", en: "Vegan wrap",
                prepMinutes: 11, price: 6.9, image: "images/dishes/green-bite/veganiskas-wrap.webp",
                description: {
                    lt: "Minkšta tortilija su lapinėmis salotomis, traškiomis daržovėmis ir augaliniu įdaru.",
                    en: "A soft tortilla packed with leafy greens, crunchy vegetables and a plant-based filling."
                }
            }
        ]
    }
];

const seedReviews = {
    lt: [
        ["Austėja", 5, "Cepelinai priminė namuose gamintus. Porcija soti, o šaltibarščiai labai gaivūs."],
        ["Mantas", 4, "Kugelis skanus, tik norėtųsi šiek tiek daugiau padažo."],
        ["Gabija", 5, "Labai patiko kibinai ir greitas užsakymo paruošimas."],
        ["Paulius", 4, "Geras tradicinis maistas, kainos visai normalios."],
        ["Ieva", 3, "Skonis geras, bet bulviniai blynai galėtų būti traškesni."],
        ["Lukas", 5, "Puikus pasirinkimas, kai norisi lietuviško maisto."]
    ],
    pizza: [
        ["Greta", 5, "Pepperoni pica su daug sūrio – tikrai užsisakysiu dar."],
        ["Nojus", 4, "Plona plutelė ir geras padažas. Calzone taip pat patiko."],
        ["Emilija", 3, "Pica skani, bet tikėjausi traškesnių kraštų."],
        ["Dovydas", 5, "Keturių sūrių pica viena geriausių šiame meniu."],
        ["Karolina", 4, "Gera porcija ir subalansuotas skonis."],
        ["Tadas", 4, "Hawaii pica nustebino – ananasas čia tikrai tinka."]
    ],
    burger: [
        ["Jonas", 4, "Sūrio burgeris sotus, mėsa gerai iškepta."],
        ["Viktorija", 5, "Bekono burgeris labai geras, patiko padažas."],
        ["Rokas", 3, "Skonis neblogas, bet bandelė buvo kiek sausa."],
        ["Monika", 4, "Vištienos burgeris lengvesnis, bet vis tiek sotus."],
        ["Simas", 5, "Didelė porcija ir geras ingredientų santykis."],
        ["Eglė", 3, "Norėtųsi daugiau daržovių, tačiau bendrai visai gerai."]
    ],
    sushi: [
        ["Lina", 5, "Sušiai atrodė švieži, ryžiai gerai paruošti."],
        ["Arnas", 4, "Kalifornijos ritiniai puikūs, miso sriuba taip pat patiko."],
        ["Viltė", 5, "Lašišos nigiri buvo labai skanūs."],
        ["Darius", 3, "Skonis geras, bet rinkinyje norėtųsi daugiau įvairovės."],
        ["Ugnė", 4, "Tvarkingas meniu ir geras skonių balansas."],
        ["Kamilė", 5, "Edamame ir sušiai – puikus derinys."]
    ],
    green: [
        ["Rūta", 5, "Cezario salotos šviežios, padažas labai geras."],
        ["Andrius", 5, "Veganiškas bowl sotus ir spalvingas."],
        ["Miglė", 4, "Humusas skanus, daržovės traškios."],
        ["Erikas", 5, "Smoothie gaivus, ne per saldus."],
        ["Saulė", 4, "Geras pasirinkimas lengvesniems pietums."],
        ["Nedas", 3, "Wrap skanus, bet norėtųsi šiek tiek didesnės porcijos."]
    ]
};
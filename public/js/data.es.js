/* ===== Contenido: 14 estaciones en orden cronológico =====
   Cada estación: lugar y momento · relato · Palabra (versículo de la Sagrada Biblia, versión oficial de la CEE) · idea · un único card para recordar, agradecer y compartir. */
const ORDEN = ['abraham','david','isaias','clamor','zacarias','anunciacion','visitacion','magnificat','juan','jose','camino','posada','pastores','nacimiento'];
/* Con N caminantes se toman las N primeras de esta lista y se ordenan cronológicamente. Belén siempre es la última. */
const PRIORIDAD = ['nacimiento','anunciacion','isaias','visitacion','zacarias','jose','camino','juan','abraham','magnificat','posada','clamor','david','pastores'];
const MAX = 14;

const EST_ES = {
abraham:{
  titulo:'La promesa bajo las estrellas', corto:'Abrahán', ref:'Génesis 12,1-4; 15,1-6',
  donde:'El desierto, camino de Canaán', cuando:'Unos 1.800 años antes de Belén',
  idea:'Todo empieza con una promesa y con alguien que se fía.',
  beats:[
    'Mucho antes de Belén, un anciano llamado Abrahán oyó una voz: «Sal de tu tierra y ve a la tierra que yo te mostraré».',
    'No tenía mapa. No tenía hijos. Solo tenía una promesa. Y con Sara, su mujer, se puso en camino.',
    'Una noche, Dios lo sacó de la tienda: «Mira al cielo y cuenta las estrellas, si puedes. Así será tu descendencia».',
    'Abrahán creyó. Y entre todas aquellas estrellas había una que, siglos después, iba a detenerse sobre Belén.'
  ],
  palabra:['Luego lo sacó afuera y le dijo: «Mira al cielo, y cuenta las estrellas, si puedes contarlas».','Gn 15,5','https://www.conferenciaepiscopal.es/biblia/genesis/#cap15'],
  card:{t:'Las estrellas',p:['Abrahán era ya anciano y no tenía hijos cuando Dios lo sacó de la tienda y le pidió que contara las estrellas, porque así de numerosa sería su descendencia. Él se fio de aquella promesa, y de esa confianza nació el pueblo en el que, siglos después, nacería Jesús.',
    'También tú estás aquí porque alguien confió antes que tú. Repasa tu historia sin prisa: ¿quién te transmitió la fe, la esperanza o las ganas de vivir?',
    'Agradécele que creyera antes que tú, en silencio o diciéndoselo si está aquí. Luego regálanos su nombre, para que esta noche sea una estrella más en nuestro cielo. Con todas ellas encendidas, echamos a andar juntos hacia Belén.']},
  gesto:'Una noche de esta semana, sal a mirar el cielo un minuto y da gracias por una persona.'
},
david:{
  titulo:'El pequeño de Belén', corto:'David', ref:'1 Samuel 16,1-13; 2 Samuel 7,8-16',
  donde:'Belén', cuando:'Unos 1.000 años antes',
  idea:'Dios elige lo pequeño. Y promete un rey de la familia de David.',
  beats:[
    'Pasaron los siglos. En un pueblo llamado Belén, el menor de ocho hermanos cuidaba ovejas. Se llamaba David, y nadie contaba con él.',
    'El profeta Samuel buscaba un rey. Miró a los hermanos mayores, altos y fuertes. Pero Dios le dijo: «El hombre mira las apariencias; el Señor mira el corazón».',
    'Mandaron llamar al pequeño. Samuel lo ungió con aceite, y el pastor de Belén llegó a ser rey.',
    'Años después, David quiso construirle una casa a Dios. Y Dios le sorprendió: «Soy yo quien te dará una casa. De tu familia nacerá un rey, y su reino durará para siempre».'
  ],
  palabra:['Pues el hombre mira a los ojos, mas el Señor mira el corazón.','1 Sam 16,7','https://www.conferenciaepiscopal.es/biblia/1-samuel/#cap16'],
  card:{t:'El pequeño que nadie llamó',p:['Cuando Samuel fue a Belén a buscar un rey, nadie pensó en llamar a David, el hermano pequeño que cuidaba las ovejas. Pero Dios mira el corazón, y prometió que de la familia de aquel pastor nacería un día el Salvador.',
    'También a ti te han mirado alguna vez así, por dentro. Recuerda un momento en que alguien vio en ti algo bueno que tú no veías: ¿quién fue, y qué vio?',
    'Agradécele aquella mirada, por dentro o en voz alta si la tienes cerca, y cuéntanos con tus palabras qué descubrió en ti. Sabiéndonos mirados así, seguimos juntos hacia Belén.']},
  gesto:'Llama o escribe esta semana a alguien a quien se suele olvidar.'
},
isaias:{
  titulo:'Una luz en la noche', corto:'Isaías', ref:'Isaías 9,1-6; 7,14',
  donde:'Jerusalén', cuando:'Unos 700 años antes',
  idea:'En plena noche, Dios anuncia una luz: un niño, Dios-con-nosotros.',
  beats:[
    'Los reyes pasaron. Llegaron guerras, destierros y noches muy largas. El pueblo caminaba a oscuras, sin saber hacia dónde.',
    'Entonces un profeta, Isaías, se puso en pie y levantó la voz en medio de la noche.',
    '«El pueblo que caminaba en tinieblas vio una luz grande. Porque un niño nos ha nacido, un hijo se nos ha dado: Príncipe de la paz».',
    '«La virgen concebirá y dará a luz un hijo, y le pondrá por nombre Emmanuel»: Dios-con-nosotros. Desde aquel día, el pueblo supo a quién esperaba.'
  ],
  palabra:['El pueblo que caminaba en tinieblas vio una luz grande; habitaba en tierra y sombras de muerte, y una luz les brilló.','Is 9,1','https://www.conferenciaepiscopal.es/biblia/isaias/#cap9'],
  card:{t:'La luz que no vi',p:['El pueblo atravesaba una noche hecha de guerra, de miedo y de opresión. Fue entonces cuando Isaías les anunció una luz grande: la salvación y la libertad que tanto esperaban iban a llegar en un Niño.',
    'También tú has tenido noches. Vuelve a una de ellas, sin prisa, y mírala con los ojos de hoy: ¿quién fue para ti un adelanto de esa luz?',
    'Dale las gracias: por dentro o, si está aquí y te nace, mirándola a los ojos. Después, regálanos su nombre o una imagen de aquel momento. Con esa gratitud seguimos juntos hacia Belén.']},
  gesto:'Enciende una vela en casa esta noche y nombra una luz del día.'
},
clamor:{
  titulo:'El pueblo que espera', corto:'La espera', ref:'Salmo 130; Isaías 63,19; Miqueas 5,1-4',
  donde:'Israel, de padres a hijos', cuando:'Siglos de espera',
  idea:'Esperar también es rezar: el deseo prepara el sitio.',
  beats:[
    'Y el pueblo esperó. Generación tras generación: abuelos, madres, niños. Todos mirando al cielo.',
    'Rezaban con los salmos: «Mi alma espera al Señor, más que el centinela la aurora».',
    'Y a veces la oración se volvía grito: «¡Ojalá rasgases el cielo y bajases!».',
    'Otro profeta, Miqueas, señaló un lugar diminuto: «Y tú, Belén, pequeña entre las aldeas de Judá: de ti saldrá el que ha de pastorear a mi pueblo».'
  ],
  palabra:['Y tú, Belén Efratá, pequeña entre los clanes de Judá, de ti voy a sacar al que ha de gobernar Israel…','Miq 5,1','https://www.conferenciaepiscopal.es/biblia/miqueas/#cap5'],
  card:{t:'Los que esperaron',p:['Durante siglos, el pueblo esperó al Salvador de generación en generación. Los abuelos enseñaron a esperar a los nietos, y muchos murieron sin ver cumplida la promesa, pero ninguno dejó de transmitirla.',
    'También tú has aprendido a esperar de alguien. Piensa en una persona que te enseñó a no perder la esperanza cuando las cosas tardaban: ¿qué hacía o decía que todavía hoy te sostiene?',
    'Dale las gracias por haberte enseñado a esperar y regálanos esa frase o ese gesto suyo, para que también nos sostenga a nosotros. Con su esperanza sumada a la nuestra, seguimos juntos hacia Belén.']},
  gesto:'Acompaña la espera de alguien (un enfermo, una persona sola) con una visita o una llamada.'
},
zacarias:{
  titulo:'El silencio de Zacarías', corto:'Zacarías', ref:'Lucas 1,5-25',
  donde:'El templo de Jerusalén', cuando:'Unos 15 meses antes de Belén',
  idea:'Dios escucha, incluso cuando ya hemos dejado de pedir.',
  beats:[
    'En tiempos del rey Herodes vivían Zacarías e Isabel. Eran buenos, eran fieles y ya eran mayores. No habían podido tener hijos.',
    'Un día, mientras Zacarías ofrecía el incienso en el templo, se le apareció un ángel: «No temas, Zacarías: tu oración ha sido escuchada. Isabel te dará un hijo, y le pondrás por nombre Juan».',
    'Zacarías dudó: «¿Cómo estaré seguro? Somos viejos». Y se quedó sin voz. Empezaba para él un silencio largo donde aprender a confiar.',
    'Isabel concibió. Y decía, con las manos sobre el vientre: «Así ha actuado el Señor conmigo».'
  ],
  palabra:['Pero el ángel le dijo: «No temas, Zacarías, porque tu ruego ha sido escuchado…».','Lc 1,13','https://www.conferenciaepiscopal.es/biblia/lucas/#cap1'],
  card:{t:'La oración que Dios no olvidó',p:['Zacarías e Isabel llevaban toda la vida pidiendo un hijo, y ya habían dejado de esperarlo cuando un ángel anunció que su oración había sido escuchada. Ese hijo sería Juan, el que prepararía el camino a Jesús.',
    'También a tu vida ha llegado algo bueno cuando ya no lo esperabas. Vuelve a ese momento: ¿qué regalo recibiste tarde, y quién estuvo a tu lado mientras esperabas?',
    'Da gracias por aquel regalo y por quien supo esperar contigo, y cuéntanos qué fue, aunque sea con una sola palabra. Sabiendo que Dios no olvida, seguimos juntos hacia Belén.']},
  gesto:'Regala a una persona mayor una hora de escucha, sin mirar el móvil.'
},
anunciacion:{
  titulo:'El sí de María', corto:'María', ref:'Lucas 1,26-38',
  donde:'Nazaret, en Galilea', cuando:'Nueve meses antes de Belén',
  idea:'Dios pide permiso. Y una joven dice sí.',
  beats:[
    'Seis meses después, en Nazaret, una aldea que no salía en los mapas, vivía una joven llamada María. Estaba prometida a José.',
    'El ángel Gabriel entró donde ella estaba: «Alégrate, llena de gracia, el Señor está contigo».',
    '«No temas, María. Concebirás y darás a luz un hijo, y le pondrás por nombre Jesús. Para Dios no hay nada imposible».',
    'El cielo entero contuvo la respiración. Y María respondió: «Aquí está la esclava del Señor; hágase en mí según tu palabra».'
  ],
  palabra:['María contestó: «He aquí la esclava del Señor; hágase en mí según tu palabra». Y el ángel se retiró.','Lc 1,38','https://www.conferenciaepiscopal.es/biblia/lucas/#cap1'],
  card:{t:'El sí',p:['En una aldea sin importancia, Dios pidió permiso a una joven para entrar en nuestra historia. María no lo entendía todo, pero dijo que sí, y con ese sí empezó a venir al mundo el Salvador.',
    'También tu vida descansa sobre síes que otros dijeron por ti. Piensa en alguien que te dijo sí cuando le costaba, y gracias a quien hoy eres quien eres: ¿quién fue, y qué arriesgó?',
    'Agradece ese sí en tu corazón o, si quien lo dijo está aquí, con una mirada. Después regálanos su nombre y lo que ese sí hizo posible en ti. Sostenidos por tantos síes, seguimos juntos hacia Belén.']},
  gesto:'Di esta semana un «sí» concreto a algo que llevas tiempo aplazando por miedo.'
},
visitacion:{
  titulo:'El abrazo de María e Isabel', corto:'Isabel', ref:'Lucas 1,39-45',
  donde:'Un pueblo en la montaña de Judá', cuando:'Pocos días después del sí',
  idea:'La alegría verdadera no se guarda: se lleva a alguien.',
  beats:[
    'María no se quedó quieta con su secreto. Se levantó y fue de prisa a la montaña, a casa de su prima Isabel.',
    'Varios días de camino cuesta arriba. Nadie la obligaba. El amor tiene prisa.',
    'En cuanto Isabel oyó el saludo de María, el niño saltó de alegría en su vientre.',
    'Llena del Espíritu Santo, Isabel exclamó: «¡Bendita tú entre las mujeres! ¿Quién soy yo para que me visite la madre de mi Señor? ¡Dichosa tú, que has creído!».'
  ],
  palabra:['Bienaventurada la que ha creído, porque lo que le ha dicho el Señor se cumplirá.','Lc 1,45','https://www.conferenciaepiscopal.es/biblia/lucas/#cap1'],
  card:{t:'El abrazo',p:['María acababa de recibir la noticia más grande de su vida y, en lugar de guardársela, se puso en camino para estar con Isabel. Cuando se abrazaron, el niño que Isabel esperaba saltó de alegría, porque Jesús ya estaba allí.',
    'También a ti te han visitado. Recuerda una vez en que alguien vino a verte, o te llamó, justo cuando lo necesitabas: ¿quién fue, y qué te trajo su presencia?',
    'Devuélvele hoy aquella visita con tu gratitud, por dentro o con un abrazo si está aquí, y cuéntanos en pocas palabras cómo fue ese encuentro. Con la alegría de quien ha sido visitado, seguimos juntos hacia Belén.']},
  gesto:'Haz esa visita o esa llamada antes de Navidad.'
},
magnificat:{
  titulo:'El canto de María', corto:'Magníficat', ref:'Lucas 1,46-56',
  donde:'La casa de Isabel', cuando:'Durante tres meses',
  idea:'Dios mira a los pequeños y da la vuelta al mundo.',
  beats:[
    'Y entonces María cantó. No fue un susurro: fue un canto que le subía desde muy hondo.',
    '«Proclama mi alma la grandeza del Señor, se alegra mi espíritu en Dios, mi salvador, porque ha mirado la humildad de su esclava».',
    '«Derriba del trono a los poderosos y enaltece a los humildes. A los hambrientos los colma de bienes».',
    'María se quedó con Isabel unos tres meses. Dos mujeres, dos promesas y una misma alegría compartida.'
  ],
  palabra:['María dijo: «Proclama mi alma la grandeza del Señor, se alegra mi espíritu en Dios, mi salvador…».','Lc 1,46-47','https://www.conferenciaepiscopal.es/biblia/lucas/#cap1'],
  card:{t:'El canto',p:['En casa de Isabel, María no pudo callarse la alegría y cantó. Dio gracias a un Dios que mira a los pequeños y hace cosas grandes en ellos, y que estaba a punto de cumplir su promesa.',
    'También en ti ha hecho Dios cosas grandes este año, aunque parezcan pequeñas. Repásalo sin prisa: ¿por qué darías gracias si hoy cantaras tu propio canto?',
    'Dale las gracias a Dios por dentro, como María, y regálanos un verso de tu canto: una sola cosa que hoy agradeces. Con ese canto hecho entre todos, seguimos juntos hacia Belén.']},
  gesto:'Escribe tu Magníficat en tres líneas y guárdalo hasta Nochebuena.'
},
juan:{
  titulo:'Su nombre es Juan', corto:'Juan', ref:'Lucas 1,57-79',
  donde:'La casa de Zacarías', cuando:'Seis meses antes de Belén',
  idea:'Lo imposible ya tiene nombre: Dios es misericordioso.',
  beats:[
    'A Isabel le llegó el tiempo y dio a luz un hijo. Vecinos y parientes se alegraron con ella.',
    'Querían llamarlo Zacarías, como su padre. Pero Isabel dijo: «No. Se llamará Juan».',
    'Preguntaron al padre. Zacarías pidió una tablilla y escribió: «Juan es su nombre». En ese instante recuperó la voz.',
    'Y lo primero que hizo fue bendecir: «Por la entrañable misericordia de nuestro Dios, nos visitará el Sol que nace de lo alto, para iluminar a los que viven en tinieblas».'
  ],
  palabra:['Por la entrañable misericordia de nuestro Dios, nos visitará el sol que nace de lo alto.','Lc 1,78','https://www.conferenciaepiscopal.es/biblia/lucas/#cap1'],
  card:{t:'Su nombre es Juan',p:['Cuando nació el hijo de Isabel y Zacarías, toda la aldea se alegró con ellos, y Zacarías recuperó la voz para bendecir a Dios. Aquel niño se llamó Juan, que significa «Dios es misericordioso», y creció para anunciar que el Salvador estaba cerca.',
    'También tu vida ha alegrado a alguien desde el principio. Piensa en las personas que te cuidaron y te vieron crecer: ¿quién se ha alegrado siempre de que existas?',
    'Dale las gracias por esa alegría, en silencio o de viva voz si está aquí, y cuéntanos cómo te la demostraba. Con esa alegría que nos precede, seguimos juntos hacia Belén.']},
  gesto:'Di a alguien una palabra de bendición: «Qué bien que existas».'
},
jose:{
  titulo:'El sueño de José', corto:'José', ref:'Mateo 1,18-24',
  donde:'Nazaret', cuando:'Unos meses antes de Belén',
  idea:'Sin entenderlo todo, José acoge y cuida.',
  beats:[
    'José, el carpintero, era un hombre justo. Cuando supo que María esperaba un hijo, no entendió nada. Y no quiso hacerle daño.',
    'Decidió apartarse en silencio. Pero aquella noche, mientras dormía, un ángel le habló en sueños.',
    '«José, hijo de David, no temas acoger a María. El hijo que espera viene del Espíritu Santo. Tú le pondrás por nombre Jesús, porque él salvará a su pueblo».',
    'José despertó e hizo lo que el ángel le había dicho. Sin discursos. Acogió a María en su casa.'
  ],
  palabra:['Cuando José se despertó, hizo lo que le había mandado el ángel del Señor y acogió a su mujer.','Mt 1,24','https://www.conferenciaepiscopal.es/biblia/mateo/#cap1'],
  card:{t:'El que cuidó en silencio',p:['José no entendía lo que estaba pasando, y aun así eligió no hacer daño y acoger a María. Sin decir una sola palabra, se convirtió en el hombre que cuidaría de Jesús y de su madre.',
    'También a ti te han cuidado así, sin ruido. Trae a la memoria a alguien que ha estado a tu lado sin pedir nada a cambio: ¿qué hizo por ti que quizá nunca le has agradecido?',
    'Dale por fin las gracias, en tu corazón o con un gesto sencillo si está aquí, y cuéntanos uno de esos cuidados que nadie más vio. Cuidados y agradecidos, seguimos juntos hacia Belén.']},
  gesto:'Haz esta semana un gesto de cuidado que nadie vaya a ver.'
},
camino:{
  titulo:'De Nazaret a Belén', corto:'El camino', ref:'Lucas 2,1-5',
  donde:'De Nazaret a Belén: unos 150 km', cuando:'Los últimos días',
  idea:'Dios no espera en la meta: viene por el camino.',
  beats:[
    'El emperador Augusto ordenó un censo: cada cual debía empadronarse en la ciudad de su familia.',
    'José, descendiente de David, tuvo que subir desde Nazaret hasta Belén. Con María, que estaba a punto de dar a luz.',
    'Unos ciento cincuenta kilómetros: polvo, cuestas, noches al raso. Un paso, y otro, y otro.',
    'Nadie lo sabía, pero por aquel sendero venía ya el esperado de todos los siglos. Dios estaba de camino.'
  ],
  palabra:['También José, por ser de la casa y familia de David, subió desde la ciudad de Nazaret, en Galilea…','Lc 2,4','https://www.conferenciaepiscopal.es/biblia/lucas/#cap2'],
  card:{t:'El camino',p:['José y María tuvieron que recorrer un camino largo que no habían elegido, con el niño a punto de nacer. Nadie lo sabía, pero por aquel sendero venía ya la alegría de todo el pueblo.',
    'También tú has recorrido caminos que no elegiste. Vuelve a uno de ellos y mira quién iba contigo: ¿quién te acompañó cuando el camino se hacía cuesta arriba?',
    'Agradécele su compañía, por dentro o diciéndoselo si hoy camina a tu lado, y regálanos un momento de aquel trayecto que no quieras olvidar. Acompañados como entonces, seguimos juntos hacia Belén.']},
  gesto:'Da un paseo sin auriculares, rezando con los pies. O acércate a alguien que ha llegado de lejos.'
},
posada:{
  titulo:'No había sitio', corto:'La posada', ref:'Lucas 2,6-7',
  donde:'Las calles de Belén', cuando:'La noche de la llegada',
  idea:'Dios llama a la puerta. Y entra donde le hacen sitio.',
  beats:[
    'Llegaron a Belén de noche. El pueblo estaba lleno de gente venida para el censo.',
    'José llamó a una puerta. Y a otra. Y a otra.',
    'No había sitio para ellos en la posada. El Rey del universo, sin una cama donde nacer.',
    'Solo quedaba un rincón donde se guardaban los animales, con un pesebre. Pobre y pequeño, pero abierto. Allí sí había sitio.'
  ],
  palabra:['…porque no había sitio para ellos en la posada.','Lc 2,7','https://www.conferenciaepiscopal.es/biblia/lucas/#cap2'],
  card:{t:'Una puerta abierta',p:['Al llegar a Belén encontraron todas las puertas cerradas, porque no había sitio para ellos. Solo un establo quedó abierto, y aquel lugar pobre fue el que acogió al Salvador.',
    'También tú has llegado alguna vez a un lugar donde no conocías a nadie. Recuerda cuando fuiste el nuevo, el de fuera: ¿quién te abrió la puerta y te hizo sentir en casa?',
    'Dale las gracias por aquella puerta abierta, en silencio o con una palabra si está aquí, y cuéntanos cómo fue llegar y encontrar sitio. Con el corazón así de abierto, entramos juntos en Belén.']},
  gesto:'Invita a alguien que estará solo estas fiestas. O deja una tarde libre para estar disponible.'
},
pastores:{
  titulo:'Los que velan en la noche', corto:'Los pastores', ref:'Lucas 2,8',
  donde:'Los campos de Belén', cuando:'Esa misma noche',
  idea:'La noticia llega primero a quienes están despiertos.',
  beats:[
    'Aquella misma noche, en los campos cercanos a Belén, unos pastores velaban por turnos cuidando su rebaño.',
    'Eran los últimos de la lista: pobres, mal vistos, sin sitio en las fiestas del pueblo.',
    'Pero estaban despiertos. Mientras la ciudad dormía, ellos miraban la noche.',
    'No lo sabían todavía: iban a ser los primeros invitados. Dios guarda sus mejores noticias para quienes velan.'
  ],
  palabra:['En aquella misma región había unos pastores que pasaban la noche al aire libre, velando por turno su rebaño.','Lc 2,8','https://www.conferenciaepiscopal.es/biblia/lucas/#cap2'],
  card:{t:'Los que velaban',p:['Aquella noche, mientras Belén dormía, unos pastores seguían despiertos cuidando su rebaño. Eran los últimos de la lista, y por eso mismo fueron los primeros en recibir la noticia.',
    'También alguien ha velado por ti. Piensa en quien se quedó despierto por ti, te esperó o rezó por ti sin que lo supieras: ¿quién ha cuidado de tu noche?',
    'Dale las gracias por tantas noches en vela, por dentro o con una mirada si está aquí, y cuéntanos una de ellas. Despiertos y agradecidos, nos acercamos juntos al pesebre.']},
  gesto:'Cada noche hasta Navidad, antes de dormir, un minuto de repaso: ¿dónde vi hoy una luz?'
},
nacimiento:{
  titulo:'Hoy os ha nacido un Salvador', corto:'Belén', ref:'Lucas 2,6-20; Juan 1,14',
  donde:'Un establo en Belén', cuando:'Hoy',
  idea:'Dios se hace pequeño para estar con nosotros.',
  beats:[
    'Y sucedió que, estando en Belén, a María le llegó la hora.',
    'Dio a luz a su hijo primogénito, lo envolvió en pañales y lo acostó en un pesebre.',
    'Un ángel se presentó a los pastores: «No temáis. Os anuncio una gran alegría para todo el pueblo: hoy os ha nacido un Salvador».',
    'Y de pronto, una multitud de ángeles: «¡Gloria a Dios en el cielo, y en la tierra paz a los hombres que Dios ama!».',
    'Los pastores fueron corriendo y encontraron a María, a José y al niño. La Palabra se hizo carne y acampó entre nosotros. Dios-con-nosotros, para siempre.'
  ],
  palabra:['…hoy, en la ciudad de David, os ha nacido un Salvador, el Mesías, el Señor.','Lc 2,11','https://www.conferenciaepiscopal.es/biblia/lucas/#cap2'],
  card:{t:'Hoy ha nacido',p:['Y por fin llegó la noche. En un establo de Belén, María dio a luz a Jesús y lo acostó en un pesebre, mientras los ángeles anunciaban una gran alegría para todo el pueblo: había nacido el Salvador.',
    'Hemos llegado hasta aquí recordando a quienes fueron para nosotros luz, cuidado y puerta abierta. Mira al Niño sin prisa, y mira a quienes han hecho este camino contigo: ¿qué alegría llevas hoy en el corazón?',
    'Dale las gracias al Niño por dentro y regálanos esa alegría en una frase, para que sea de todos. Hemos llegado juntos a Belén.']},
  gesto:'En Nochebuena, antes de cenar, proponed un minuto de silencio ante el belén y decid juntos: «Gracias por venir».'
}
};

function planPara(n){
  const set = new Set(PRIORIDAD.slice(0, Math.max(1, Math.min(MAX, n))));
  return ORDEN.filter(id => set.has(id));
}

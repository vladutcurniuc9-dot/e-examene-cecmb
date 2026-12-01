/* Shared features for every study section; no question banks are added here. */
const studyPreparationModes=[['daily','⚡','Provocarea zilnică','Ежедневное задание'],['spaced','🌱','Repetare inteligentă','Интервальное повторение'],['short','🪴','Pași mici','Маленькие шаги'],['shuffle','🔀','Amestecat','В случайном порядке'],['ordered','📘','În ordine','По порядку'],['wrong','🎯','Greșite','Работа над ошибками'],['star','⭐','Stelate','Избранные вопросы'],['flash','🃏','Flashcards','Карточки'],['hard','🔥','Mod Dificil','Сложный режим'],['pin','📌','Lista mea','Мой список'],['search','🔎','Caută','Поиск'],['exam','📝','Examen','Экзамен'],['tutor','✦','Tutor AI Medical CMB','Медицинский ИИ-тьютор CMB']];
function studyPreparation(){if(studyHasExams())return home();view(`<h1>${studyText('Moduri de pregătire','Режимы подготовки')}</h1><p class="hero-note">${studyText('Ai aceleași moduri de pregătire ca restul comunității. Acestea vor putea fi folosite după publicarea întrebărilor pentru secțiunea ta.','Вам доступны те же режимы подготовки, что и остальным учащимся. Их можно будет использовать после публикации вопросов для вашего раздела.')}</p><div class="grid">${studyPreparationModes.map(([id,icon,ro,ru])=>`<button class="tile" data-study-mode="${id}">${icon} ${studyText(ro,ru)}<small>${studyText('Materiale în pregătire','Материалы готовятся')}</small></button>`).join('')}</div><button class="pill gh" data-study="home">${studyText('← Acasă','← На главную')}</button>`,studyText('Pregătire','Подготовка'))}
const studyCommunityHome=home;
home=function(){studyCommunityHome();if(!U?.year||studyHasExams())return;const main=$('#main');main.insertAdjacentHTML('afterbegin',`<section id="cmb-level-slot">${cmbLevelCard()}</section><div class="path-note">${studyText('Același XP, aceleași niveluri și același Clasament CMB pentru toate grupele. XP se acordă pentru activități eligibile verificate pe server. Întrebările și bonusurile de examen vor deveni disponibile după publicarea materialelor secțiunii tale.','Единая система XP, уровней и рейтинга CMB для всех групп. XP начисляется за подходящие действия, проверенные сервером. Проверенные задания и бонусы зависят от опубликованных материалов вашей группы.')}</div><button class="study-card" data-study-community="preparation"><span>📚</span><strong>${studyText('Toate modurile de pregătire','Все режимы подготовки')}</strong><span>→</span></button><section id="cmb-home">${cmbHome()}</section><div class="row"><button class="pill gh" data-cmb="achievements">${studyText('Realizările mele','Мои достижения')}</button><button class="pill gh" data-study-community="stats">${studyText('Statistici','Статистика')}</button></div>`);studyTranslate();cmbRefresh().then(studyTranslate).catch(()=>{})};
const studySharedCalendar=cmbCalendar;
cmbCalendar=async function(){if(studyHasExams())return studySharedCalendar();view(`<h1>${studyText('Calendarul meu de învățare','Мой учебный календарь')}</h1><div class="glass"><p>${studyText('Calendarul și planificarea sunt disponibile pentru toate grupele. Nu există încă examene în secțiunea ta; vei putea alege termene și genera planuri imediat ce sunt publicate materialele.','Календарь и планирование доступны всем группам. В вашем разделе пока нет экзаменов; выбор сроков и создание планов станут доступны после публикации материалов.')}</p></div><button class="pill gh" data-study="home">${studyText('← Acasă','← На главную')}</button>`,studyText('Calendarul meu','Мой календарь'))};
const studySharedStats=stats;
stats=function(){if(studyHasExams())return studySharedStats();return cmbProfile()};
document.body.addEventListener('click',e=>{const mode=e.target.closest('[data-study-mode]');if(mode){const entry=studyPreparationModes.find(m=>m[0]===mode.dataset.studyMode);return view(`<h1>${entry[1]} ${studyText(entry[2],entry[3])}</h1><div class="glass"><p>${studyText('Acest mod este pregătit pentru grupa ta, însă nu are încă întrebări disponibile. Nu a fost adăugat niciun examen.','Этот режим предусмотрен для вашей группы, но вопросы пока отсутствуют. Экзамены ещё не добавлены.')}</p></div><button class="pill gh" data-study-community="preparation">${studyText('← Moduri de pregătire','← Режимы подготовки')}</button><button class="pill gh" data-study="home">${studyText('Acasă','На главную')}</button>`,studyText('Materiale în pregătire','Материалы готовятся'))}const b=e.target.closest('[data-study-community]');if(b?.dataset.studyCommunity==='preparation')return studyPreparation();if(b?.dataset.studyCommunity==='stats')return stats()});
Object.assign(studyRuLabels,{
 'Un plan care ține cont de timpul tău':'План с учётом вашего времени','Calendarul meu de învățare':'Мой учебный календарь','Câte zile mai ai până la examen? Hai să le organizăm.':'Сколько дней до экзамена? Давайте составим план.','Competiție opțională':'Участие в рейтинге по желанию','CLASAMENTUL CMB':'РЕЙТИНГ CMB','Spațiul tău privat':'Ваш личный раздел','Profilul meu':'Мой профиль','Nivel, realizări și preferințe de confidențialitate':'Уровень, достижения и настройки конфиденциальности','Doar tu vezi statisticile de învățare':'Статистика обучения видна только вам','XP permanent':'Общий XP','XP săptămânal':'XP за неделю','Zile consecutive':'Дней подряд','Examene valide':'Завершённые экзамены','Locul săptămânal':'Место за неделю','Acuratețe':'Точность','Minute active':'Минут активности','Schimbă fotografia':'Изменить фото','Șterge fotografia':'Удалить фото','Fotografia este privată până la verificarea pentru clasament.':'Фотография не публикуется до проверки для рейтинга.','Preferințe publice':'Настройки публичного профиля','Numele afișat în clasament':'Имя в рейтинге','Vreau să particip la clasament. Numele meu public, nivelul, XP-ul săptămânal și fotografia aprobată pot fi văzute de elevii autentificați.':'Я хочу участвовать в рейтинге. Моё публичное имя, уровень, XP за неделю и одобренное фото будут видны вошедшим в систему учащимся.','Permit afișarea anului de studiu în clasament.':'Разрешаю показывать мой курс в рейтинге.','Păstrează conversațiile tutorului pentru întrebările mele. Pot opri această opțiune și șterge istoricul.':'Сохранять мои беседы с тьютором. Я могу отключить сохранение и удалить историю.','Salvează preferințele':'Сохранить настройки','Evoluția XP':'Динамика XP','Graficul apare după primele activități validate.':'График появится после первых подтверждённых действий.','Discipline de consolidat':'Предметы для повторения','Rezolvă câteva întrebări pentru recomandări bazate pe progres.':'Ответьте на вопросы, чтобы получить рекомендации по вашему прогрессу.','Realizările mele':'Мои достижения','Recunoașterea activității tale reale de învățare.':'Достижения за ваше обучение.','Vezi toate':'Посмотреть все','Încă blocată':'Пока не получено','← Acasă':'← На главную','Toți anii · participare voluntară':'Все курсы · участие по желанию','Ediția curentă':'Текущая неделя','Ediție arhivată':'Архивная неделя','Săptămâna începe luni, ora 00:00 · Europe/Chișinău':'Неделя начинается в понедельник в 00:00 · Europe/Chisinau','Următoarea ediție în':'До следующей недели','Nume public':'Публичное имя','Anul afișat':'Показанный курс','Toți anii':'Все курсы','Ediție / Campionii CMB':'Неделя / Чемпионы CMB','Săptămâna curentă':'Текущая неделя','Aplică':'Применить','Filtrul pe an include doar elevii care permit afișarea anului.':'Фильтр по курсу учитывает только учащихся, разрешивших его показ.','Loc':'Место','Elev':'Учащийся','Nivel':'Уровень','Preferințe de participare':'Настройки участия','Nu sunt participanți pentru această selecție. Participarea se activează din Profilul meu.':'По выбранным условиям участников нет. Участие включается в личном профиле.','← Înapoi':'← Назад','Următorii →':'Далее →','Încă fără participant public':'Пока нет участника','Comunitatea CMB':'Сообщество CMB','Conectare / cont nou':'Вход / регистрация','Conectează-te pentru XP validat, profil și funcții comunitare. Progresul din previzualizare rămâne în acest browser.':'Войдите для сохранения XP, профиля и участия в сообществе. Без аккаунта прогресс сохраняется в этом браузере.','ÎncepătorCMB':'Новичок CMB','PracticantCMB':'Практикант CMB','AsistentCMB':'Ассистент CMB','ExpertCMB':'Эксперт CMB','Profesor CMB':'Профессор CMB','Primii pași':'Первые шаги','Minte strălucită':'Светлая голова','Anatomist CMB':'Анатом CMB','Perfecționist':'Перфекционист','Perseverență':'Упорство','Disciplină de fier':'Железная дисциплина','Campion CMB':'Чемпион CMB','Top 10 CMB':'Топ-10 CMB','Veteran CMB':'Ветеран CMB','Legendă CMB':'Легенда CMB','Finalizează un examen valid.':'Завершите экзамен.','Răspunde corect la 100 de întrebări distincte.':'Ответьте правильно на 100 разных вопросов.','Răspunde corect la 500 de întrebări sau structuri distincte de anatomie.':'Ответьте правильно на 500 разных вопросов или структур по анатомии.','Finalizează un examen valid cu 100%.':'Завершите экзамен со 100% правильных ответов.','Învață în 7 zile consecutive.':'Учитесь 7 дней подряд.','Învață în 30 de zile consecutive.':'Учитесь 30 дней подряд.','Ocupă locul I la finalul unei ediții săptămânale.':'Займите первое место по итогам недели.','Încheie o ediție în primii zece.':'Завершите неделю в первой десятке.','Finalizează 100 de examene valide.':'Завершите 100 экзаменов.','Atinge 200.000 XP și nivelul Profesor CMB.':'Наберите 200 000 XP и получите уровень «Профессор CMB».','XP-ul validat și clasamentul sunt disponibile cu un cont.':'Сохранение XP и рейтинг доступны после входа.','Ai atins cel mai înalt nivel virtual CMB.':'Вы достигли высшего виртуального уровня CMB.','Fotografia mea':'Моя фотография','Zoom':'Масштаб','Poziție orizontală':'Горизонтальное положение','Poziție verticală':'Вертикальное положение','Salvează fotografia':'Сохранить фото','Închide decuparea':'Закрыть обрезку','Caută un coleg':'Найти учащегося'
});
// Translate changed text and controls, including late-arriving server results.
const studyLocaleAttrs=['placeholder','aria-label'];
function studyTranslateLabel(node){
 const source=node.nodeValue,label=source.trim();
 const next=Object.hasOwn(studyRuLabels,label)?source.replace(label,studyRuLabels[label]):source
  .replace(/^Anul (\d)(.*)$/,'Курс $1$2').replace(/^(\d[\d., ]*) XP săptămâna aceasta$/,'$1 XP за эту неделю')
  .replace(/^Locul (\d)$/,'Место $1').replace(/^(.*?) XP până la (.*)$/,'$1 XP до уровня $2').replace(/^Obținută la /,'Получено: ');
 if(next!==source)node.nodeValue=next;
}
function studyTranslateControl(element){
 for(const attr of studyLocaleAttrs){
  const caption=element.getAttribute(attr);
  if(caption&&Object.hasOwn(studyRuLabels,caption)&&caption!==studyRuLabels[caption])element.setAttribute(attr,studyRuLabels[caption]);
 }
}
function studyTranslateBranch(node){
 const element=node.nodeType===Node.TEXT_NODE?node.parentElement:node;
 if(!element?.closest?.('.app, .cmb-dialog')||element.closest('script, style, textarea'))return;
 if(node.nodeType===Node.TEXT_NODE){studyTranslateLabel(node);return;}
 const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
 for(let child=walker.nextNode();child;child=walker.nextNode())studyTranslateLabel(child);
 studyTranslateControl(node);
 for(const control of node.querySelectorAll('[placeholder], [aria-label]'))studyTranslateControl(control);
}
const pendingStudyTranslations=new Set();
let studyTranslationQueued=false;
const studyTranslationObserver=new MutationObserver(records=>{
 if(!studyRussian())return;
 for(const record of records){
  if(record.type==='attributes'){studyTranslateControl(record.target);continue;}
  if(record.type==='characterData')pendingStudyTranslations.add(record.target);
  else for(const node of record.addedNodes)pendingStudyTranslations.add(node);
 }
 if(!pendingStudyTranslations.size||studyTranslationQueued)return;
 studyTranslationQueued=true;
 requestAnimationFrame(()=>{
  studyTranslationQueued=false;
  if(studyRussian())for(const node of pendingStudyTranslations){
   if(!node.isConnected)continue;
   let parent=node.parentNode;
   while(parent&&!pendingStudyTranslations.has(parent))parent=parent.parentNode;
   if(!parent)studyTranslateBranch(node);
  }
  pendingStudyTranslations.clear();
 });
});
studyTranslationObserver.observe(document.body,{
 childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:studyLocaleAttrs,
});
if(U?.year&&!studyHasExams())home();

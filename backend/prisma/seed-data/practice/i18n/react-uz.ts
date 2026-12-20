import { checkTexts, type PracticeTranslation } from "./types.js";

/** Uzbek text of the React lessons (42–61). Code, names and the texts a page must show stay as in the English original. */
export const PRACTICE_REACT_UZ: PracticeTranslation = {
  lessons: {
    42: { title: "React va Vite", summary: "React va Vite nima qiladi, birinchi komponent va ilova sahifada qanday ishga tushadi." },
    43: { title: "JSX va komponentlar", summary: "JSX qoidalari, figurali qavsdagi ifodalar va sahifani funksiya-komponentlardan yigʻish." },
    44: { title: "Props", summary: "Ota komponentdan bolaga maʼlumot uzatish, standart qiymatlar, children va qayta ishlatiladigan komponentlar." },
    45: { title: "State va useState asoslari", summary: "Renderlar orasida qiymatni eslab qolish, hodisalar, chegaralar, almashtirgichlar va funksional yangilash." },
    46: { title: "Conditional Rendering", summary: "Ternary operator, &&, erta return hamda mehmon, rollar, yuklanish va xato ekranlari." },
    47: { title: "List, map va key", summary: "Arraylarni chiqarish, barqaror key, qidiruv, filtrlar, saralash va boʻsh holat." },
    48: { title: "Controlled Forms", summary: "State boshqaradigan maydonlar, butun forma uchun bitta handler, tekshiruv, xatolar va tozalash." },
    49: { title: "Component Architecture va Lifting State Up", summary: "Komponentlar daraxti, eng yaqin ota komponentdagi umumiy state va callbacklar: savatcha misolida." },
    50: { title: "useEffect", summary: "Renderdan tashqaridagi ishlar: dependencies, intervallar, cleanup va Pomodoro taymeri." },
    51: { title: "React bilan API ishlatish", summary: "Effekt ichida fetch, yuklanish, xato, boʻsh va qayta urinish holatlari: davlatlar roʻyxati misolida." },
    52: { title: "React Router", summary: "Sahifalar, NavLink, layout, dinamik manzillar, koddan navigatsiya va 404 sahifa." },
    53: { title: "Context API", summary: "Prop drillingsiz umumiy mavzu va foydalanuvchi: createContext, provider va useContext." },
    54: { title: "Custom Hooks", summary: "useToggle, useDocumentTitle va useLocalStorage’da qayta ishlatiladigan mantiq." },
    55: { title: "Task Manager, 1-qism", summary: "Ilovaning CRUD asosi: vazifa qoʻshish, bajarish, oʻchirish va tahrirlash." },
    56: { title: "Task Manager, 2-qism", summary: "Muhimlik, muddat, qidiruv, statistika, reducer va saqlanadigan maʼlumot." },
    57: { title: "React va AI Prompt", summary: "Prompt formulasi, maʼlumotdan rejalangan landing sahifa va AI yozgan kodni tekshirish." },
    58: { title: "Admin Dashboard", summary: "Yon panel, qayta ishlatiladigan jadval, statistika, filtrlar va sahifalash." },
    59: { title: "Expense Tracker", summary: "Daromad, xarajat va balans: formalar, tahrirlash, kategoriyalar va saqlanadigan maʼlumot." },
    60: { title: "Product Catalog", summary: "API’dan kelgan mahsulotlar: yuklanish holatlari, filtrlar, batafsil sahifa va sevimlilar." },
    61: { title: "News Platform", summary: "Yakuniy loyiha: sahifalar, jonli maʼlumot, izohlar, saqlanganlar va mavzu bitta ilovada." },
  },
  challenges: {
    "react-first-component": {
      title: "Birinchi komponentingiz",
      description: "Har bir Vite loyihasi boshlanadigan komponentni yozing: App.",
      learningObjective: "Komponent JSX qaytaradigan funksiya ekanini va React u qaytargan narsani koʻrsatishini bilish.",
      instructions: `React sahifani komponentlardan quradi: ular JSX qaytaradigan funksiyalar. Vite loyihani ishga tushiradi va oʻzgarishlaringizni darhol koʻrsatadi. Bu yerda muharrir src/App.jsx oʻrnida.
- div ichiga Hello, React! matnli h1 qoʻshing.
- Uning ostiga Built with Vite deb koʻrsatadigan p qoʻshing. Vite soʻzini tool oʻzgaruvchisidan figurali qavs bilan oling: {tool}.
- "export default" ni saqlang: sahifa siz eksport qilgan komponentni koʻrsatadi.`,
      checks: checkTexts({
        heading: ["h1 da Hello, React! yozilgan", "div ichida <h1>Hello, React!</h1> yozing."],
        paragraph: ["Paragrafda Built with Vite yozilgan", "h1 ostida <p>Built with {tool}</p> yozing."],
        expression: ["Vite soʻzi tool oʻzgaruvchisidan olingan", "Oʻzgaruvchini koʻrsatish uchun JSX’da figurali qavs ishlating: {tool}."],
      }),
    },
    "react-root-render": {
      title: "Ilovani oʻzingiz ishga tushiring",
      description: "Reactni sahifaga Vite loyihasidagi main.jsx kabi ulang.",
      learningObjective: "createRoot va render yordamida komponentni #root elementi ichida koʻrsatish.",
      instructions: `Vite loyihasida src/main.jsx index.html’dagi boʻsh <div id="root"> ni topadi va Reactga ilovani oʻsha yerga chizishni aytadi. Bu amaliyotda buni odatda CodeArena bajaradi. Bu safar oʻzingiz qiling.
- "react-dom/client" dan createRoot, "react" dan StrictMode import qiling.
- document.getElementById("root") uchun root yarating.
- <App /> ni <StrictMode> ichida render qiling.`,
      checks: checkTexts({
        "create-root": ["Kodingiz root yaratadi va unga render qiladi", 'Fayl oxirida createRoot(document.getElementById("root")).render(…) ni chaqiring.'],
        "app-shown": ["Sahifada App komponenti koʻrinadi", "render’ga <StrictMode> ichidagi <App /> ni bering."],
        "strict-mode": ["App StrictMode ichiga olingan", '{ StrictMode } ni "react" dan import qiling va <StrictMode><App /></StrictMode> yozing.'],
      }),
    },
    "react-jsx-profile": {
      title: "HTML’dan JSX’ga",
      description: "HTML parchasini toʻgʻri JSX’ga aylantiring va maʼlumot bilan toʻldiring.",
      learningObjective: "HTML va JSX farqlarini bilish: className, htmlFor, yopilgan teglar, bitta ota element va {ifodalar}.",
      instructions: `Muharrirdagi izohda oddiy HTML bor. Uni section ichida JSX qilib yozing.
- class className boʻladi, for htmlFor, readonly readOnly boʻladi, har bir teg yopiladi (<input />).
- h2 da user obyektidagi toʻliq ismni koʻrsating: Ali Karimov.
- p.next-year da yoshni obyektdan hisoblang: Next year: 15.
- Konsolda ogohlantirish qolmasin.`,
      checks: checkTexts({
        name: ["h2.name toʻliq ismni koʻrsatadi", '<h2 className="name">{user.firstName} {user.lastName}</h2> yozing.'],
        "next-year": ["p.next-year Next year: 15 ni koʻrsatadi", "Qavs ichida hisoblang: {user.age + 1}."],
        label: ["Label city maydoniga tegishli, maydonda Tashkent turibdi", 'Label’da htmlFor="city", inputda id="city" value={user.city} ishlating.'],
        "from-object": ["Ism va yosh user obyektidan olingan", "Figurali qavsda user.firstName, user.lastName va user.age ni ishlating."],
        "no-warnings": ["React ogohlantirish chiqarmaydi", "Konsolni oʻqing: u React tanimagan atributni yoki yetishmayotgan readOnly’ni aytadi."],
      }),
    },
    "react-portfolio-components": {
      title: "Boʻlaklardan yigʻilgan portfolio",
      description: "Bitta sahifani Header, Hero, Skills va Footer’ga boʻling va ularni App’da yigʻing.",
      learningObjective: "Bir nechta funksiya-komponent yozish va ularni Fragment ichida birlashtirish.",
      instructions: `Haqiqiy sahifa kichik komponentlar daraxtidir. Portfolioni toʻrtta komponentdan yigʻing. Komponent nomi bosh harf bilan boshlanadi.
- Header Ali.dev matnli header elementini qaytaradi.
- Hero class’i hero boʻlgan section qaytaradi: Frontend developer yozuvli h1 va Contact me tugmasi.
- Skills class’i skills boʻlgan section qaytaradi: aynan uchta li bor ul: HTML, CSS, React.
- Footer istalgan matnli footer qaytaradi.
- App toʻrtala komponentni shu tartibda, ortiqcha divsiz, Fragment (<>…</>) ichida koʻrsatadi.`,
      checks: checkTexts({
        hero: ["Hero’da h1 va tugma bor", 'Ichida h1 va button bor <section className="hero"> qaytaring.'],
        skills: ["Skills HTML, CSS va React’ni sanaydi", "section.skills dagi ul ichiga uchta li qoʻying."],
        footer: ["Footer’da matn bor", "Qisqa matnli <footer> qaytaring."],
        composition: ["App toʻrt qismni tartib bilan va oʻramsiz koʻrsatadi", "div oʻrniga Fragment qoʻying: <> <Header /> <Hero /> <Skills /> <Footer /> </>."],
      }),
    },
    "react-course-card": {
      title: "Bitta karta, koʻp kurs",
      description: "Koʻrsatadigan hamma narsani props orqali oladigan CourseCard yozing.",
      learningObjective: "Maʼlumotni otadan bolaga props bilan uzatish, ularni destructuring qilish va biriga standart qiymat berish.",
      instructions: `Props — ota komponent bolaga beradigan maʼlumot. Bola uni faqat oʻqiydi.
- CourseCard title, price va duration oladi. Ularni parametrlar qatorida destructuring qiling.
- U class’i course-card boʻlgan article qaytaradi: nomi h3 da, davomiyligi p.duration da, narxi p.price da, masalan 450000 UZS.
- duration berilmasa, 3 months koʻrsatilsin: standart qiymat ishlating.
- App nomi va narxi har xil uchta karta koʻrsatadi. Kamida bittasiga duration berilmaydi.`,
      checks: checkTexts({
        props: ["Karta olgan nomi, davomiyligi va narxini koʻrsatadi", 'Props’ni ishlating: <h3>{title}</h3>, <p className="duration">{duration}</p>, <p className="price">{price} UZS</p>.'],
        default: ["Davomiylik berilmasa, karta 3 months ni koʻrsatadi", 'Propga standart qiymat bering: { title, price, duration = "3 months" }.'],
        three: ["App uchta har xil kurs koʻrsatadi", "<CourseCard … /> ni uch marta har xil props bilan ishlating."],
        "uses-default": ["App’dagi kartalardan biri standart davomiylikdan foydalanadi", "Uchta kartadan birida duration’ni yozmang."],
      }),
    },
    "react-button-variants": {
      title: "Har joyga mos tugma",
      description: "Istalgan kontentni children orqali oʻraydigan Button va Panel yarating.",
      learningObjective: "children, variant propi va funksiya propi bilan komponentlarni qayta ishlatiladigan qilish.",
      instructions: `Yaxshi komponent har xil props bilan qayta-qayta ishlatiladi.
- Button children, variant, disabled va onClick oladi. Standart variant primary.
- U class’i btn va btn-{variant} boʻlgan button qaytaradi, masalan btn btn-danger, disabled va onClick’ni uzatadi va children’ni koʻrsatadi.
- Panel title va children oladi va class’i panel boʻlgan section qaytaradi: title h2 da, keyin children.
- App ichida primary Save tugmasi va danger Delete tugmasi bor Panel koʻrsatadi.`,
      checks: checkTexts({
        variant: ["Class variantga mos, standarti primary", 'Class’ni propdan tuzing: className={`btn btn-${variant}`}, variant = "primary".'],
        children: ["Button children’ni koʻrsatadi", "<button> va </button> orasiga {children} yozing."],
        click: ["Bosish onClick propini chaqiradi, tugma oʻchirilgan boʻlsa chaqirmaydi", "Props’ni uzating: <button onClick={onClick} disabled={disabled}>."],
        panel: ["Panel sarlavhasini va ichidagi hamma narsani koʻrsatadi", '<section className="panel"><h2>{title}</h2>{children}</section> qaytaring.'],
        app: ["App panel ichida Save va danger Delete’ni koʻrsatadi", "Ikkala tugmani <Panel title=…> va </Panel> orasiga qoʻying."],
      }),
    },
    "react-counter": {
      title: "Chegarasi bor sanagich",
      description: "Sonni renderlar orasida eslab qoling va uni tugmalar bilan oʻzgartiring.",
      learningObjective: "useState’ni ishlatish, bosishlarga javob berish va state oʻzgarganda komponent nega qayta render boʻlishini koʻrish.",
      instructions: `Oddiy oʻzgaruvchi keyingi renderda unutiladi. State esa eslab qolinadi, uning oʻzgarishi sahifani yangilaydi.
- Sonni state’da saqlang. U 0 dan boshlanadi.
- Uni p.count da koʻrsating.
- Uchta tugma: +1, -1 va Reset.
- Son hech qachon 0 dan pastga tushmaydi.
- Son 0 boʻlganda -1 va Reset tugmalari oʻchirilgan boʻladi.`,
      checks: checkTexts({
        plus: ["+1 har safar bitta qoʻshadi", "const [count, setCount] = useState(0); va onClick={() => setCount(count + 1)}."],
        minus: ["-1 bitta ayiradi", "count - 1 ni oʻrnatadigan -1 tugmasini qoʻshing."],
        limit: ["0 da -1 va Reset tugmalari oʻchirilgan", "disabled atributini ishlating: disabled={count === 0}."],
        reset: ["Reset 0 ga qaytaradi", "onClick={() => setCount(0)}."],
        "use-state": ["Son useState bilan saqlanadi", 'useState’ni "react" dan import qiling va App ichida chaqiring.'],
      }),
    },
    "react-reaction-panel": {
      title: "Layklar, tafsilot va +3",
      description: "Bir nechta state bilan ishlang va birini ketma-ket bir necha marta yangilang.",
      learningObjective: "Boolean’ni almashtirish, qiymatni state’dan hisoblash va setX(previous => …) funksional shaklini ishlatish.",
      instructions: `Maqolaga uchta reaksiya kerak.
- Class’i like boʻlgan tugma layklar sonini koʻrsatadi. U 12 dan boshlanadi: birinchi bosish 13, keyingisi yana 12 qiladi. Maqola yoqtirilgan paytda uning aria-pressed qiymati true. Sonni liked state’idan hisoblang: unga ikkinchi state kerak emas.
- Show details tugmasi istalgan matnli p.details ni ochadi va shundan keyin Hide details deb ataladi. Yopiq degani p.details sahifada yoʻq degani.
- +3 points tugmasi tayyor addPoint funksiyasini uch marta chaqiradi. p.points aynan 3 ga oshishi kerak. addPoint’ni tuzating: setPoints(points + 1) har safar eski qiymatni koʻradi.`,
      checks: checkTexts({
        like: ["Layk tugmasi 12 va 13 orasida almashadi", "liked’ni state’da saqlang va LIKES + (liked ? 1 : 0) ni koʻrsating."],
        details: ["Tafsilot ochiladi va yopiladi", 'open’ni state’da saqlang: {open && <p className="details">…</p>}, tugma matnini ham open’ga qarab tanlang.'],
        three: ["+3 points aynan 3 qoʻshadi", "Funksional shaklni ishlating: setPoints((previous) => previous + 1)."],
        functional: ["addPoint oldingi qiymatdan foydalanadi", "setPoints’ga son emas, funksiya bering."],
      }),
    },
    "react-welcome-panel": {
      title: "Mehmonmi yoki oʻquvchi?",
      description: "Mehmon va tizimga kirgan oʻquvchiga har xil panel koʻrsating.",
      learningObjective: "Nimani render qilishni ternary operator va && bilan tanlash, sahifada ortiqcha 0 chiqishining oldini olish.",
      instructions: `WelcomePanel user (obyekt yoki null) va unread (son) oladi.
- Foydalanuvchi yoʻq boʻlsa: h2 da Please sign in matni va Sign in tugmasi.
- Foydalanuvchi bor boʻlsa: h2 da Welcome, Ali! (foydalanuvchi ismi), tugmada Sign out.
- Foydalanuvchi va kamida bitta oʻqilmagan xabar boʻlsa: span.badge da, masalan, 3 new.
- Oʻqilmagan xabar 0 ta boʻlsa, ular uchun hech narsa koʻrsatilmaydi: na badge, na 0.
- App’da tugma mehmon va 3 ta oʻqilmagan xabari bor oʻquvchi Ali orasida almashtiradi. Bosishni onToggle nomli prop orqali uzating.`,
      checks: checkTexts({
        guest: ["Mehmon Please sign in va Sign in tugmasini koʻradi", "Foydalanuvchini tekshiring: user ? … : …"],
        student: ["Oʻquvchi ismi bilan kutib olinadi va chiqa oladi", "Foydalanuvchi bor boʻlsa <h2>Welcome, {user.name}!</h2> va Sign out tugmasini koʻrsating."],
        badge: ["Oʻqilmagan xabarlar badge’da koʻrinadi", 'Oʻquvchi paneli ichida: {unread > 0 && <span className="badge">{unread} new</span>}.'],
        "no-zero": ["Oʻqilmagan xabar 0 ta boʻlsa, hech narsa koʻrinmaydi", "unread && … 0 ni chiqaradi. Taqqoslang: unread > 0 && …"],
        toggle: ["App’da tugma tizimga kiritadi va chiqaradi", "Tugmaga onClick={onToggle} bering."],
      }),
    },
    "react-user-cabinet": {
      title: "Foydalanuvchi kabineti",
      description: "Bitta komponent, oltita holat: yuklanish, xato, mehmon, bloklangan va ikkita rol.",
      learningObjective: "Maxsus holatlar uchun erta return, rollar uchun obyekt yoki switch ishlatish.",
      instructions: `Cabinet status ("loading", "error" yoki "ready") va user (null yoki { name, role, blocked }) oladi. Avval maxsus holatlarni, har birini alohida erta return bilan hal qiling.
- loading: Loading… matnli p.loading
- error: role="alert" boʻlgan element va Something went wrong matni.
- ready, lekin foydalanuvchi yoʻq: Guest yozuvli h2.
- bloklangan foydalanuvchi: roli qanday boʻlmasin, Account blocked yozuvli h2.
- student: h2 da ism hamda My courses va My homework bor roʻyxat (ul).
- admin: h2 da ism hamda Users, Payments va Settings bor roʻyxat.
- App ready holatidagi oʻquvchi uchun <Cabinet> ni koʻrsatadi.`,
      checks: checkTexts({
        states: ["Yuklanish va xatoning oʻz ekranlari bor", 'if (status === "loading") return …; bilan boshlang, "error" uchun ham shunday qiling.'],
        guest: ["Foydalanuvchi boʻlmasa, kabinetda Guest yoziladi", "Status tekshiruvlaridan keyin: if (!user) return <h2>Guest</h2>;"],
        blocked: ["Bloklangan foydalanuvchi faqat Account blocked’ni koʻradi", "user.blocked ni rollardan oldin tekshiring."],
        roles: ["Oʻquvchi va admin oʻz menyusini koʻradi", "Roʻyxatni user.role boʻyicha tanlang va h2 da user.name ni koʻrsating."],
      }),
    },
    "react-news-list": {
      title: "Maʼlumotdan yangiliklar roʻyxati",
      description: "Arrayni map bilan kartalarga aylantiring va har biriga barqaror key bering.",
      learningObjective: "Arrayni map bilan chiqarish, toʻgʻri key tanlash va boʻsh roʻyxatni hisobga olish.",
      instructions: `NewsList items oladi: { id, title, category, views } obyektlari arrayi.
- Har bir element uchun class’i news-card boʻlgan article koʻrsating: sarlavha h3 da, kategoriya span.badge da, koʻrishlar p.views da, masalan 120 views.
- Har bir article’ga key bering: elementning indeksi emas, id si.
- Array boʻsh boʻlsa, faqat No news yet matnli p.empty ni koʻrsating.
- App berilgan news arrayini NewsList’ga uzatadi.`,
      checks: checkTexts({
        cards: ["Har bir element sarlavhasi, kategoriyasi va koʻrishlari bilan kartaga aylanadi", 'items.map((item) => <article className="news-card" key={item.id}>…</article>) ishlating.'],
        key: ["Har bir kartada key bor", "key={item.id} ni map ichidagi eng tashqi elementga yozing."],
        "stable-key": ["Key sifatida id ishlatilgan: tartib oʻzgarsa ham kartalar oʻz oʻrnini saqlaydi", "Roʻyxat tartibi oʻzgarsa, indeks ham oʻzgaradi. item.id ni ishlating."],
        empty: ["Boʻsh roʻyxatda No news yet yoziladi", 'if (items.length === 0) return <p className="empty">No news yet</p>;'],
      }),
    },
    "react-news-filter": {
      title: "Qidiruv, filtr va top 3",
      description: "Qidiruv maydoni, kategoriya filtri va eng koʻp oʻqilgan yangiliklar roʻyxatini qoʻshing.",
      learningObjective: "Koʻrinadigan roʻyxatni asl arrayni oʻzgartirmasdan filter va sort bilan state’dan hisoblash.",
      instructions: `State’da faqat qidiruv matni va kategoriyani saqlang. Qolgan hammasi render paytida hisoblanadi.
- type="search" boʻlgan input sarlavha boʻyicha filtrlaydi. Bosh harflar va matn atrofidagi boʻshliqlar ahamiyatsiz.
- select All va barcha kategoriyalarni taklif qiladi. Ikkala filtr birga ishlaydi.
- Koʻrinadigan yangiliklar — ul.results ichidagi li elementlari, asl tartibda.
- Hech narsa mos kelmasa, roʻyxat oʻrniga Nothing found matnli p.empty ni koʻrsating.
- ol.popular doim eng koʻp koʻrilgan 3 yangilik sarlavhasini, eng koʻpidan boshlab koʻrsatadi. sort arrayni oʻzgartiradi, shuning uchun nusxasini saralang.`,
      checks: checkTexts({
        search: ["Qidiruv harf katta-kichikligi va chetdagi boʻshliqlarga qaramay topadi", "item.title.toLowerCase().includes(query.trim().toLowerCase()) bilan taqqoslang."],
        category: ["select kategoriya boʻyicha filtrlaydi, All hammasini koʻrsatadi", "select boshqariladigan boʻlsin: value={category} va onChange. Kategoriya All yoki teng boʻlsa, elementni qoldiring."],
        together: ["Ikkala filtr birga ishlaydi", "Ikki shartni bitta filter ichida && bilan birlashtiring."],
        empty: ["Mos kelmasa, sahifada Nothing found yoziladi", "Filtrlangan roʻyxat uzunligini tekshiring."],
        popular: ["Top 3 koʻrishlar boʻyicha saralangan va roʻyxatni buzmaydi", "[...news].sort((a, b) => b.views - a.views).slice(0, 3)"],
      }),
    },
    "react-signup-form": {
      title: "Bitta obyekt, bitta handler",
      description: "Jonli koʻrinishi bor boshqariladigan kursga yozilish formasini yarating.",
      learningObjective: "Butun formani bitta state obyektida saqlash va bitta handleChange bilan yangilash.",
      instructions: `Boshqariladigan formada maydon qiymatlarining yagona manbasi React state’idir: value state’dan keladi, onChange uni oʻzgartiradi.
- Barcha maydonlarni state’dagi bitta obyektda saqlang: name, course va agree.
- Maydonlar: name="name" boʻlgan input, Frontend, Backend va Design bor name="course" boʻlgan select (Frontend birinchi) va name="agree" boʻlgan checkbox.
- Uchalasi uchun bitta handleChange ishlating. event.target’dan name, type, value va checked’ni oʻqing.
- p.preview yozish paytida ism va kursni koʻrsatadi, masalan Ali · Design.
- Sign up tugmasi checkbox belgilanmaguncha oʻchirilgan turadi.
- Formani yuborish sahifani qayta yuklamaydi (preventDefault) va istalgan matnli p.sent ni koʻrsatadi.`,
      checks: checkTexts({
        preview: ["Koʻrinish ism va kursga ergashadi", "p.preview da {form.name} · {form.course} ni koʻrsating, har bir maydonga value va onChange bering."],
        controlled: ["Uchala maydonni state boshqaradi", "value={form.name}, value={form.course} va checked={form.agree} ni, har birini onChange={handleChange} bilan ishlating."],
        "one-handler": ["Bitta handler maydonni nomi boʻyicha yangilaydi", 'setForm((previous) => ({ ...previous, [name]: type === "checkbox" ? checked : value }));'],
        consent: ["Sign up faqat checkbox belgilanganda yoqiladi", "disabled={!form.agree}"],
        submit: ["Yuborish sahifani saqlaydi va tasdiqni koʻrsatadi", "onSubmit ichida event.preventDefault() ni chaqiring va sent state’ini oʻrnating."],
      }),
    },
    "react-form-validation": {
      title: "Tekshiruvli akademiya formasi",
      description: "Beshta maydonni tekshiring, xato maydon ostida xabar koʻrsating va muvaffaqiyatdan keyin tozalang.",
      learningObjective: "Yuborishda xatolar obyektini qaytaradigan sof funksiya bilan tekshirish.",
      instructions: `Berilgan formada beshta boshqariladigan maydon bor: name, phone, age, password va confirm. Tekshiruvni qoʻshing.
- validate(form) ni yozing. U har bir xato maydon uchun bitta xabarli obyekt, hammasi joyida boʻlsa boʻsh obyekt qaytaradi.
- name: chetdagi boʻshliqlarni hisoblamaganda kamida 2 ta belgi.
- phone: +998 va undan keyin aynan 9 ta raqam.
- age: 12 dan 17 gacha butun son.
- password: kamida 6 ta belgi. confirm: password bilan bir xil.
- Yuborishda har bir xabarni id si {field}-error boʻlgan p.error da, masalan name-error, oʻz label’idan keyin koʻrsating.
- Xato boʻlmasa, p.success ni koʻrsating va barcha maydonlarni tozalang. Xatoli yangi urinish p.success ni yana yashiradi.`,
      checks: checkTexts({
        rules: ["validate aynan xato maydonlarni topadi", "Har bir maydon uchun bitta qoidani tekshiring. Telefon uchun /^\\+998\\d{9}$/ ishlating."],
        messages: ["Boʻsh formani yuborish xato maydonlar uchun xabar koʻrsatadi", 'errors’ni state’da saqlang, handleSubmit’da oʻrnating va {errors[field] && <p className="error" id={`${field}-error`}>…} ni koʻrsating.'],
        fixed: ["Tuzatilgan maydonning xabari keyingi urinishda yoʻqoladi", "Butun errors obyektini validate(form) ning yangi natijasi bilan almashtiring."],
        success: ["Toʻgʻri forma muvaffaqiyatni koʻrsatadi va tozalanadi", "Object.keys(errors).length === 0 boʻlsa, success state’ini oʻrnating va setForm(EMPTY) qiling."],
        "success-hides": ["Muvaffaqiyat xabari xato urinishdan keyin yoʻqoladi", "Xatolar boʻlsa, success state’ini false qiling."],
      }),
    },
    "react-temperature-sync": {
      title: "Ikki maydon, bitta haqiqat",
      description: "State’ni ota komponentga koʻchirib, Selsiy va Farengeyt maydonlarini mos tuting.",
      learningObjective: "State’ni yuqoriga koʻtarish: qiymat ota komponentniki, bolalar uni va callback’ni props orqali oladi.",
      instructions: `Hozir har bir maydonning oʻz state’i bor, shuning uchun ular bir-birini bilmaydi. Bir xil maʼlumot kerak boʻlgan ikki komponent uni eng yaqin umumiy ota komponentdan olishi kerak.
- TemperatureInput’dan state’ni olib tashlang. U id, label, value va onChange oladi va onChange’ni yangi matn bilan chaqiradi.
- App bitta haqiqat manbasini saqlaydi, masalan { value, scale }, ikkinchi haroratni undan hisoblaydi.
- Formulalar: F = C × 9 / 5 + 32 va C = (F − 32) × 5 / 9. Bitta kasr xonasigacha yaxlitlang: Math.round(x * 10) / 10.
- Bitta maydon boʻsh boʻlsa, ikkinchisi ham boʻsh.
- p.state 100 °C dan boshlab Water boils, undan pastda Water does not boil deydi. Maydonlar boʻsh paytda u hech narsa koʻrsatmaydi.`,
      checks: checkTexts({
        "to-fahrenheit": ["Selsiy yozilsa, Farengeyt toʻladi", "scale c boʻlganda Farengeyt maydoniga hisoblangan qiymat beriladi."],
        "to-celsius": ["Farengeyt yozilsa, Selsiy bitta kasr xonasigacha yaxlitlanib toʻladi", "Math.round(((f - 32) * 5 / 9) * 10) / 10"],
        empty: ["Bitta maydonni tozalash ikkinchisini ham tozalaydi", "Matn boʻsh boʻlsa, hisoblashdan oldin boʻsh satr qaytaring."],
        boiling: ["Gap ikkala maydondagi haroratga ergashadi", "Selsiy qiymatini bir marta hisoblang va 100 bilan taqqoslang."],
        lifted: ["TemperatureInput faqat ota komponent berganini koʻrsatadi", "TemperatureInput’dan useState’ni oʻchiring: value va onChange props’ini ishlating."],
      }),
    },
    "react-shopping-cart": {
      title: "Xarid savatchasi",
      description: "Products va Cart App’dagi bitta state’dan foydalanadi: qoʻshish, sonini oʻzgartirish, oʻchirish, tozalash.",
      learningObjective: "Maʼlumot props bilan pastga, oʻzgarishlar callback bilan yuqoriga oqadigan komponentlar daraxtini loyihalash.",
      instructions: `Products va Cart — qoʻshnilar, shuning uchun savatcha App’da turadi. Ikkala komponentni yozing va ularga maʼlumot hamda callback’lar bering.
- Products har bir mahsulotni nomi, narxi va Add tugmasi bilan li.product qilib koʻrsatadi.
- Cart har bir tanlangan mahsulotni li.cart-item qilib koʻrsatadi: nomi, soni span.qty da va −, +, Remove tugmalari.
- Savatchada bor mahsulotni qoʻshish ikkinchi qator ochmaydi, sonini oshiradi.
- Soni 1 boʻlganda − mahsulotni olib tashlaydi.
- p.total summani Total: 250 koʻrinishida koʻrsatadi. Clear tugmasi savatchani boʻshatadi.
- Boʻsh savatchada faqat Cart is empty matnli p.empty koʻrinsin: total ham, Clear ham yoʻq.
- Eski array yoki uning obyektlarini hech qachon oʻzgartirmang: map, filter va {...item} bilan yangisini yarating.`,
      checks: checkTexts({
        add: ["Add mahsulotni savatchaga soladi va takrorlanganining sonini oshiradi", "id savatchada boʻlsa, map bilan quantity’ni oshiring, aks holda [...cart, { ...product, quantity: 1 }]."],
        quantity: ["+ va − sonini oʻzgartiradi, 1 da − qatorni oʻchiradi", "Kamaytirgandan keyin quantity’si 0 boʻlganlarni filter bilan olib tashlang."],
        remove: ["Remove faqat oʻz mahsulotini oʻchiradi", "cart.filter((item) => item.id !== id)"],
        total: ["Summa har bir oʻzgarishga ergashadi", "Uni render paytida hisoblang: cart.reduce((sum, item) => sum + item.price * item.quantity, 0)."],
        clear: ["Clear savatchani boʻshatadi, boʻsh savatchada total yoʻq", "setCart([]) qiling, elementlar boʻlmasa boʻsh xabarni erta qaytaring."],
        immutable: ["Savatcha arrayi joyida oʻzgartirilmaydi", "Savatchada push, splice yoki quantity++ ishlatmang. Yangi array yarating."],
      }),
    },
    "react-title-effect": {
      title: "Dependencies’i toʻgʻri effekt",
      description: "Brauzer yorligʻi nomini faqat xabarlar soni oʻzgarganda almashtiring.",
      learningObjective: "Effekt qachon ishlashini va dependency array uni qanday boshqarishini bilish.",
      instructions: `Effekt renderdan tashqaridagi ishlar uchun: yorliq nomi, taymerlar, soʻrovlar. Undan keyingi array uni qaysi qiymatlar qayta ishga tushirishini aytadi.
- document.title’ga joriy count bilan (2) Messages ni yozadigan va console.log bilan title updated ni chiqaradigan effekt yozing.
- U birinchi renderda va count har oʻzgarganda ishlaydi. Matn maydoniga yozish uni ishga tushirmasligi kerak.
- Komponent paydo boʻlganda bir marta ishlaydigan ikkinchi effekt yozing: u ready ni chiqaradi.
- Sarlavhani effektdan tashqarida oʻrnatmang.`,
      checks: checkTexts({
        title: ["Yorliq nomi joriy sonni koʻrsatadi", "useEffect(() => { document.title = `(${count}) Messages`; }, [count]);"],
        dependencies: ["Yozish sarlavha effektini ishga tushirmaydi", "Dependency arrayda faqat count’ni yozing."],
        once: ["ready boshida bir marta chiqadi", "Ikkinchi effektga boʻsh array bering: useEffect(() => { … }, []);"],
        effects: ["Ikkita alohida effekt bor", "Har birining oʻz dependency arrayi bor ikkita useEffect chaqiring."],
      }),
    },
    "react-live-timer": {
      title: "Ortidan tozalaydigan taymer",
      description: "Soniyalarni setInterval bilan sanang va taymer yoʻqolganda intervalni toʻxtating.",
      learningObjective: "Effektda biror ishni boshlash va uni cleanup funksiyasida bekor qilish.",
      instructions: `Interval komponenti sahifadan ketgandan keyin ham davom etadi. Bu xotira sizib chiqishi (memory leak). Effekt qaytargan funksiya uning cleanup’idir.
- Timer 0 dan boshlanadi va har soniyada bitta qoʻshadi. p.time vaqtni 00:07 koʻrinishida koʻrsatadi (daqiqa:soniya, har biri ikki xonali).
- Intervalni effektda boshlang va cleanup’da clearInterval bilan toʻxtating.
- Interval ichida setSeconds((s) => s + 1) funksional shaklini ishlating, shunda taymerning butun umriga bitta interval yetadi.
- Har tikda console.log bilan tick chiqaring.
- App’dagi tugma taymerni koʻrsatadi va yashiradi. Yashiringandan keyin hech narsa tiklamaydi, qayta koʻrsatilgan taymer 00:00 dan boshlanadi.`,
      checks: checkTexts({
        counts: ["Vaqt har soniyada oshadi", "useEffect(() => { const id = setInterval(…, 1000); return () => clearInterval(id); }, []);"],
        format: ["75 soniyadan keyin 01:15 koʻrinadi", 'Math.floor(seconds / 60) va seconds % 60, har biri String(x).padStart(2, "0") bilan.'],
        cleanup: ["Yashirilgan taymer tiklashdan toʻxtaydi", "Effektdan clearInterval chaqiradigan funksiya qaytaring."],
        "one-interval": ["Faqat bitta interval yaratiladi", "Boʻsh dependency array va setSeconds’ning funksional shaklini ishlating."],
        restart: ["Qayta koʻrsatilgan taymer 00:00 dan boshlanadi", "Soniyalarni App’da emas, Timer state’ida saqlang."],
      }),
    },
    "react-pomodoro": {
      title: "Pomodoro taymeri",
      description: "Start, pauza va reset bor ish va tanaffus taymeri.",
      learningObjective: "Effektni state bilan boshqarish va bir nechta qiymatni kerakli paytda oʻzgartirish.",
      instructions: `25 daqiqa ishlang, 5 daqiqa dam oling. WORK va BREAK konstantalarini (soniyada) ishlating.
- p.mode Work yoki Break’ni, p.time qolgan vaqtni koʻrsatadi: boshida 25:00.
- Start sanashni boshlaydi, har soniyada bir qadam, tugma esa Pause deb ataladi. Pause vaqtni saqlaydi. Start oʻsha joydan davom etadi.
- Reset taymerni toʻxtatadi va Work hamda 25:00 ga qaytaradi.
- Vaqt tugaganda taymer darhol ikkinchi rejimda davom etadi: 25 daqiqalik Work’dan keyin Break 05:00, yana 5 daqiqadan keyin Work 25:00.
- Taymer ishlayotganda yorliq nomi vaqt va rejim boʻladi, masalan 24:59 Work. Ishlamayotganda nomi Pomodoro.`,
      checks: checkTexts({
        start: ["Startgacha hech narsa siljimaydi, keyin ortga sanaydi", "running’ni state’da saqlang va intervalni effektda faqat running true boʻlganda boshlang."],
        pause: ["Pause vaqtni saqlaydi, Start davom ettiradi", "running’ni dependency arrayga qoʻying: cleanup intervalni toʻxtatadi."],
        switch: ["Work Break’ga va orqaga almashadi", "Qolgan vaqt 0 ga yetganda rejimni almashtiring va yangi rejim vaqtini oʻrnating."],
        reset: ["Reset toʻxtatadi va Work 25:00 ga qaytaradi", "running’ni false, rejimni Work, vaqtni WORK qiling."],
        title: ["Yorliq nomi ishlayotgan taymerga ergashadi", "document.title’ni running, vaqt va rejimdan oʻrnatadigan alohida effekt yozing."],
      }),
    },
    "react-countries-load": {
      title: "Davlatlarni API’dan yuklash",
      description: "Sahifa ochilganda maʼlumot soʻrang va yuklanish, xato hamda natijani koʻrsating.",
      learningObjective: "Effekt ichida async/await bilan fetch ishlatish va soʻrov holatini state bilan ifodalash.",
      instructions: `/api/countries manzili { code, name, capital, population } obyektlari arrayi bilan javob beradi. Maʼlumot index.html oxirida turibdi. Javob haqiqiy tarmoqdagidek biroz kechikadi.
- Komponent paydo boʻlganda maʼlumotni bir marta soʻrang.
- Kutish paytida Loading… matnli p.loading ni koʻrsating.
- Keyin har bir davlatni li.country qilib koʻrsating: nomi strong’da, poytaxti span.capital da.
- Server xato bilan javob bersa, fetch oʻzi xato bermaydi: response.ok’ni tekshiring.
- Server xato bilan javob bersa yoki tarmoq boʻlmasa, role="alert" bilan Could not load countries ni koʻrsating. Loading ham yoʻqolishi kerak.`,
      checks: checkTexts({
        loading: ["Javob kelguncha Loading… koʻrinadi", "loading = true bilan boshlang va finally’da false qiling."],
        data: ["Har bir davlat nomi va poytaxti bilan koʻrinadi", "const data = await response.json(); setCountries(data); keyin map."],
        once: ["Soʻrov bir marta yuboriladi", "Effektga boʻsh dependency array bering."],
        errors: ["Server xatosi ham, uzilgan tarmoq ham xabarni koʻrsatadi", "if (!response.ok) throw new Error(…); va ikkala holatni try/catch bilan tuting."],
      }),
    },
    "react-countries-explorer": {
      title: "Countries Explorer",
      description: "Qidiring, mintaqa boʻyicha filtrlang, xatodan keyin qayta urinib koʻring va davlatni oching.",
      learningObjective: "Bitta ishlaydigan sahifada soʻrov holati bilan interfeys holatini birlashtirish.",
      instructions: `Yuklash sahifasidan davom eting. Har bir davlatda region ham bor.
- input type="search" nomi boʻyicha, harf katta-kichikligiga qaramay filtrlaydi. select All va maʼlumotda bor mintaqalarni takrorsiz taklif qiladi.
- li.country nomni tugmada koʻrsatadi. Uni bosish section.detail ni ochadi: nomi h2 da, poytaxti va aholisi, masalan 36 million. Close uni yopadi.
- Hech narsa mos kelmasa: Nothing found matnli p.empty.
- Xatodan keyin role="alert" va Try again tugmasini koʻrsating. U soʻrovni qayta yuboradi: alert yoʻqoladi va Loading… koʻrinadi.
- Qidiruv va filtrlash yangi soʻrov yubormaydi.`,
      checks: checkTexts({
        filters: ["Qidiruv va mintaqa yangi soʻrovlarsiz birga ishlaydi", "Yuklangan arrayni render paytida filtrlang."],
        regions: ["select’da All va har bir mintaqa bir martadan bor", '["All", ...new Set(countries.map((c) => c.region))]'],
        detail: ["Davlat poytaxti va aholisi bilan ochiladi va yopiladi", "Tanlangan davlatni (yoki kodini) state’da saqlang, hech narsa ochilmagan boʻlsa null."],
        empty: ["Mos kelmasa Nothing found koʻrinadi, lekin yuklanish paytida emas", "Xabarni faqat status ready va filtrlangan roʻyxat boʻsh boʻlganda koʻrsating."],
        retry: ["Try again soʻrovni takrorlaydi va muvaffaqiyatli boʻlishi mumkin", "Soʻrovni load funksiyasiga koʻchiring va uni effektdan ham, tugmadan ham chaqiring."],
      }),
    },
    "react-router-pages": {
      title: "Qayta yuklanmaydigan sahifalar",
      description: "Kichik saytga uchta sahifa, qayerda ekaningizni koʻrsatadigan menyu va 404 sahifa qoʻshing.",
      learningObjective: "BrowserRouter, Routes, Route va NavLink’ni sozlash hamda nomaʼlum manzillarni tutish.",
      instructions: `React Router har bir manzil uchun yangi sahifa yuklamasdan boshqa komponentni koʻrsatadi. "react-router" dan import qiling (eski loyihalar "react-router-dom" ishlatadi, bu yerda ikkala nom ham ishlaydi). Koʻrish oynasi sahifalarni koʻrsatadi, lekin manzil satrini koʻrsatmaydi.
- Ilovani BrowserRouter bilan oʻrang.
- Yoʻllar: / Home’ni, /news News’ni, /about About’ni koʻrsatadi. Har bir sahifaning nomi h1 da.
- nav ichida shu nomli uchta NavLink bor. NavLink active class’ini oʻzi qoʻshadi. Home’ga end propini bering, aks holda u hamma joyda faol boʻladi.
- Boshqa har qanday manzil Page not found yozuvli h1 va Go home Link’ini koʻrsatadi.
- <a href> ishlatmang: u sahifani qayta yuklaydi.`,
      checks: checkTexts({
        navigate: ["Menyu uchta sahifani ochadi va manzilni oʻzgartiradi", '<Route path="/news" element={<News />} /> va qolganlarini <Routes> ichiga qoʻying.'],
        direct: ["Manzilni toʻgʻridan-toʻgʻri ochish oʻz sahifasini koʻrsatadi", "Route’lardagi path’larni tekshiring."],
        active: ["Menyuda aynan bitta element faol", 'NavLink’ni, Home uchun <NavLink to="/" end> ni ishlating.'],
        "not-found": ["Nomaʼlum manzil Page not found va uyga yoʻlni koʻrsatadi", '<Route path="*" element={<NotFound />} />'],
        "no-anchor": ["Havolalar Link va NavLink bilan qilingan", "<a href> ni <Link to> bilan almashtiring."],
      }),
    },
    "react-router-news-detail": {
      title: "Bitta route, barcha maqolalar",
      description: "Umumiy layout, har bir maqola uchun sahifa va kategoriya sahifasini qoʻshing.",
      learningObjective: "Outlet bilan ichma-ich route’lar, useParams va useNavigate’ni ishlatish.",
      instructions: `Istalgancha maqola uchun bitta dinamik route yetadi: /news/:id.
- Layout header’ni, keyin <Outlet /> orqali joriy sahifani, keyin footer’ni koʻrsatadi. Uni barcha sahifalar ishlatadi. Header’da News Link’i bor.
- /news barcha sarlavhalarni /news/{id} ga havola qilib koʻrsatadi.
- /news/:id sarlavhani h1 da, matnni p.text da va oldingi sahifaga qaytaradigan Back tugmasini koʻrsatadi: navigate(-1). Parametr satr, maʼlumotdagi id esa son ekanini unutmang.
- /category/:name h1 da kategoriya nomini yozadi va faqat uning yangiliklarini koʻrsatadi. Maqola sahifasida kategoriya unga havola boʻladi.
- Nomaʼlum id News not found yozuvli h1 ni koʻrsatadi.
- / tashrif buyuruvchini /news ga yuboradi: <Navigate to="/news" replace />.`,
      checks: checkTexts({
        layout: ["Har bir sahifa header va footer orasida koʻrinadi", "Layout’da <Outlet /> ni header va footer orasiga qoʻying."],
        detail: ["Maqola roʻyxatdan ham, toʻgʻridan-toʻgʻri manzilidan ham ochiladi", "const { id } = useParams(); news.find((item) => item.id === Number(id))"],
        back: ["Back oldingi sahifaga qaytaradi", "const navigate = useNavigate(); <button onClick={() => navigate(-1)}>Back</button>"],
        category: ["Kategoriya sahifasida faqat uning yangiliklari bor", "/category/:name route’ida name parametri boʻyicha filtrlang."],
        unknown: ["Nomaʼlum id News not found ni koʻrsatadi", "find undefined qaytarsa, maqolani ishlatishdan oldin <h1>News not found</h1> qaytaring."],
      }),
    },
    "react-theme-context": {
      title: "Butun ilova uchun mavzu",
      description: "Mavzuni har bir komponent orqali uzatish oʻrniga context bilan ulashing.",
      learningObjective: "Context va provider yaratish, uni hook bilan oʻqish va tanlovni localStorage’da saqlash.",
      instructions: `Propni unga muhtoj boʻlmagan komponentlar orqali uzatish prop drilling deyiladi. Context qiymatni soʻragan komponentga toʻgʻridan-toʻgʻri beradi.
- ThemeContext va ThemeProvider yarating: provider theme’ni ("light" yoki "dark") state’da saqlaydi, bolalariga theme va toggleTheme beradi.
- Context qiymatini qaytaradigan useTheme’ni yozing.
- Page class’ini mavzudan oladi: <main className={theme}>.
- ThemeButton yorugʻ mavzuda Dark mode, qorongʻida Light mode deb yozadi va mavzuni almashtiradi.
- Header props’siz qoladi: u mavzu haqida hech narsa bilmaydi.
- Mavzuni localStorage’da theme kaliti ostida oddiy matn qilib saqlang va saqlangani bilan boshlang. Saqlangan mavzu boʻlmasa, light bilan boshlang.`,
      checks: checkTexts({
        toggle: ["Tugma sahifa mavzusini va oʻz matnini almashtiradi", "Page’da ham, ThemeButton’da ham { theme, toggleTheme } ni useTheme() dan oling."],
        save: ["Tanlov localStorage’da saqlanadi", '[theme] li effektda: localStorage.setItem("theme", theme);'],
        restore: ["Ilova saqlangan mavzu bilan boshlanadi", 'useState(() => localStorage.getItem("theme") ?? "light")'],
        hook: ["useTheme mavzuni va uni oʻzgartiradigan funksiyani beradi", "function useTheme() { return useContext(ThemeContext); }"],
        context: ["Mavzu context orqali yetib boradi, Header props olmaydi", "createContext va useContext’ni ishlating, function Header() ni parametrsiz qoldiring."],
      }),
    },
    "react-user-context": {
      title: "Kim tizimga kirgan?",
      description: "Sahifaning bir necha qismi ishlatadigan, kirish va chiqishi bor foydalanuvchi contextini qoʻshing.",
      learningObjective: "Amallari bor contextni loyihalash, uni boshqalardan ajratish va notoʻgʻri ishlatishdan himoyalash.",
      instructions: `Navbar, profil va dashboard — hammasiga foydalanuvchi kerak. Uni oʻzining alohida contextiga qoʻying.
- UserProvider user’ni (boshida null) saqlaydi va bolalariga user, login(name) va logout beradi.
- login boʻsh ismga eʼtibor bermaydi va chetdagi boʻshliqlarni olib tashlaydi. Foydalanuvchi: { name, role: "student" }.
- useUser context qiymatini qaytaradi. UserProvider tashqarisida ishlatilsa, xabarida UserProvider tilga olingan Error tashlaydi. Shunda xato darhol topiladi.
- Navbar span.who da Guest’ni yoki foydalanuvchi ismini Sign out tugmasi bilan koʻrsatadi.
- LoginForm’da input va Sign in tugmasi bor. U faqat mehmonlarga koʻrinadi.
- Dashboard mehmonlarga p.locked da Sign in to see your courses ni, kirgan foydalanuvchiga h2 da {name}'s courses ni koʻrsatadi, masalan Ali's courses.`,
      checks: checkTexts({
        guest: ["Mehmon forma va yopiq dashboardni koʻradi", "user null boʻlganda LoginForm va p.locked ni koʻrsating."],
        login: ["Kirgandan keyin har bir qism foydalanuvchini biladi", "Yuborishda login(name) ni chaqiring, Navbar va Dashboard’da user’ni useUser() bilan oʻqing."],
        "empty-name": ["Boʻsh ism bilan kirib boʻlmaydi", "Foydalanuvchini oʻrnatishdan oldin login’da name.trim() ni tekshiring."],
        logout: ["Chiqish mehmon sahifasiga qaytaradi", "logout user’ni null qiladi."],
        guarded: ["Provider tashqarisidagi useUser xatoni tushuntiradi", 'const value = useContext(UserContext); if (value === null) throw new Error("useUser must be used inside UserProvider");'],
      }),
    },
    "react-use-toggle": {
      title: "Birinchi oʻz hook’laringiz",
      description: "Takrorlangan mantiqni useToggle va useDocumentTitle’ga koʻchiring.",
      learningObjective: "Custom hook yozish: nomi use bilan boshlanadigan va boshqa hook’larni chaqiradigan funksiyalar.",
      instructions: `App’dagi menyu va qorongʻi rejim bir xil true/false mantiqini ishlatadi. Uni bir marta hook qilib yozing.
- useToggle(initial = false) array qaytaradi: qiymat va uni teskarisiga oʻgiradigan toggle funksiyasi.
- useDocumentTitle(title) sarlavha har oʻzgarganda document.title’ni oʻrnatadi.
- App’da useToggle’ni ikki marta ishlating. Menu tugmasi kamida bitta havola yoki matni bor nav’ni ochadi va yopadi, Theme tugmasi main class’ini light va dark orasida almashtiradi. Ikkalasi bir-biriga xalaqit bermasligi kerak.
- useDocumentTitle yordamida yorliq nomi menyu ochiqligida Menu open, yopiqligida CodeArena boʻladi.`,
      checks: checkTexts({
        "toggle-hook": ["useToggle berilgan qiymatdan boshlanadi va uni teskarisiga oʻgiradi", "const [value, setValue] = useState(initial); const toggle = () => setValue((v) => !v); return [value, toggle];"],
        "title-hook": ["useDocumentTitle oʻz argumentiga ergashadi", "useEffect(() => { document.title = title; }, [title]);"],
        independent: ["Menyu va mavzu alohida oʻzgaradi", "useToggle’ni ikki marta chaqiring: har chaqiruvning oʻz state’i bor."],
        "app-title": ["Yorliq nomi menyu ochiqmi yoki yoʻqmi, shuni aytadi", 'useDocumentTitle(menuOpen ? "Menu open" : "CodeArena");'],
        reused: ["useToggle App’da ikki marta chaqirilgan", "const [menuOpen, toggleMenu] = useToggle(); const [dark, toggleDark] = useToggle();"],
      }),
    },
    "react-use-local-storage": {
      title: "Yangilashdan keyin ham qoladigan yangiliklar",
      description: "useLocalStorage’ni yozing va uning asosida saqlangan yangiliklar roʻyxatini yarating.",
      learningObjective: "State, effekt va JSON’ni buzilgan maʼlumotdan himoyalangan hook’da birlashtirish.",
      instructions: `useLocalStorage(key, initial) useState kabi ishlaydi, lekin qiymat sahifa yangilangandan keyin ham joyida turadi.
- U [value, setValue] qaytaradi. setValue oddiysi kabi qiymat ham, funksiya ham qabul qiladi.
- Boshida kalitni JSON.parse bilan oʻqiydi. Saqlangan qiymat boʻlmasa yoki saqlangan matn buzilgan boʻlsa, initial’ni ishlatadi: oʻqishni try/catch ichiga oling.
- Har bir oʻzgarish JSON.stringify bilan saqlanadi.
- App’da saqlangan yangiliklar id’larini saved kaliti ostida tuting. Har bir li.news da Save tugmasi bor, u Saved’ga aylanadi, qayta bosish id’ni olib tashlaydi.
- p.count Saved: 2 ni koʻrsatadi. ul.saved saqlangan yangiliklar sarlavhalarini sanaydi. Hech narsa saqlanmagan boʻlsa, oʻrniga Nothing saved yet matnli p.empty ni koʻrsating.`,
      checks: checkTexts({
        hook: ["Hook har bir oʻzgarishni JSON qilib saqlaydi va funksiya qabul qiladi", "useEffect(() => { localStorage.setItem(key, JSON.stringify(value)); }, [key, value]);"],
        reads: ["Saqlangan qiymatdan, matn buzilgan boʻlsa initial’dan boshlanadi", "useState(() => { try { … JSON.parse … } catch { return initial; } }) ichida oʻqing."],
        save: ["Save va Saved almashadi, roʻyxat va son ergashadi", "saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id]"],
        refresh: ["Yangilangandan keyin saqlangan yangiliklar joyida", 'App’da useLocalStorage("saved", []) ni ishlating.'],
      }),
    },
    "react-task-add": {
      title: "Task Manager: vazifa qoʻshish",
      description: "Task manager’ni boshlang: roʻyxatga kategoriyali vazifa qoʻshadigan forma.",
      learningObjective: "Boshqariladigan formani state’dagi roʻyxatga ulash va har bir vazifaga takrorlanmas id berish.",
      instructions: `CRUD’ning birinchi qadami — Create.
- Formada name="title" boʻlgan input, Study, Home va Sport (Study birinchi) bor name="category" boʻlgan select va Add task tugmasi bor.
- Yuborish roʻyxat oxiriga { id, title, category, done: false } obyektini qoʻshadi. Sarlavha chetidagi boʻshliqlarni olib tashlang.
- Boʻsh sarlavha hech narsa qoʻshmaydi va p.error ni koʻrsatadi. Xato keyingi muvaffaqiyatli qoʻshishdan soʻng yoʻqoladi.
- Qoʻshgandan keyin sarlavha maydoni yana boʻsh, kategoriya esa tanlanganicha qoladi.
- Har bir vazifa li.task boʻlib, sarlavhasi span.title da, kategoriyasi span.badge da.
- Vazifa boʻlmasa, No tasks yet matnli p.empty ni koʻrsating.
- Ikki vazifaning sarlavhasi bir xil boʻlishi mumkin, shuning uchun id takrorlanmasin: crypto.randomUUID(), sanagich yoki sanagichli vaqt.`,
      checks: checkTexts({
        add: ["Forma vazifalarni roʻyxat oxiriga qoʻshadi", "onSubmit ichida: event.preventDefault(); setTasks([...tasks, { id, title: title.trim(), category, done: false }]);"],
        clear: ["Sarlavha tozalanadi, kategoriya qoladi", 'Qoʻshgandan keyin setTitle("") ni chaqiring, kategoriyaga tegmang.'],
        "empty-title": ["Boʻsh sarlavha xatoni koʻrsatadi va hech narsa qoʻshmaydi", "title.trim() boʻsh boʻlsa, xatoni oʻrnating va qoʻshishdan oldin return qiling."],
        "empty-list": ["Vazifa boʻlmasa, sahifada No tasks yet yoziladi", '{tasks.length === 0 && <p className="empty">No tasks yet</p>}'],
        unique: ["Bir xil sarlavhali vazifalar key ogohlantirishisiz yonma-yon turadi", "Key sifatida sarlavhani emas, takrorlanmas id ni ishlating."],
      }),
    },
    "react-task-toggle-delete": {
      title: "Task Manager: bajarish va oʻchirish",
      description: "Vazifalarni bajarilgan deb belgilang, bittalab oʻchiring va tugaganlarini tozalang.",
      learningObjective: "Eski arrayni oʻzgartirmasdan elementlarni id boʻyicha yangilash va oʻchirish.",
      instructions: `Roʻyxat tayyor. Update (bajarilgan yoki yoʻq) va Delete’ni qoʻshing. Qatorni task, onToggle va onDelete props’li TaskItem komponentiga ajrating.
- Har bir li.task da done’ni koʻrsatadigan va oʻzgartiradigan checkbox bor. Tugagan vazifaning li’sida done class’i bor.
- Delete tugmasi faqat oʻz vazifasini oʻchiradi.
- p.left nechta vazifa tugamaganini aytadi: 2 tasks left, lekin 1 task left.
- Clear completed tugmasi barcha tugagan vazifalarni olib tashlaydi. Ular boʻlmasa, tugma oʻchirilgan.
- TaskItem’da state yoʻq: u onToggle(task.id) va onDelete(task.id) ni chaqiradi.`,
      checks: checkTexts({
        toggle: ["Checkbox done’ni koʻrsatadi va oʻzgartiradi", '<input type="checkbox" checked={task.done} onChange={() => onToggle(task.id)} /> va { ...task, done: !task.done } bilan map.'],
        delete: ["Delete faqat oʻz vazifasini oʻchiradi", "setTasks(tasks.filter((task) => task.id !== id))"],
        left: ["Sanagich ergashadi: bitta uchun task, qolganida tasks", "const left = tasks.filter((task) => !task.done).length; keyin soʻzni tanlang."],
        clear: ["Clear completed tugaganlarni olib tashlaydi va ularsiz oʻchirilgan", "disabled={!tasks.some((task) => task.done)}"],
        item: ["TaskItem bosishlarni props orqali xabar qiladi", "TaskItem’da onToggle(task.id) va onDelete(task.id) ni chaqiring."],
      }),
    },
    "react-task-edit": {
      title: "Task Manager: joyida tahrirlash",
      description: "Vazifani matn maydoniga va orqaga aylantiring: saqlash va bekor qilish bilan.",
      learningObjective: "Vaqtinchalik tahrir state’ini saqlangan maʼlumotdan ajratish va klaviatura bilan ishlash.",
      instructions: `Tahrirlash CRUD’ning eng nozik qismi: foydalanuvchi saqlamaguncha vazifaning oʻzi oʻzgarmasligi kerak.
- Har bir li.task sarlavhani span.title da va Edit tugmasini koʻrsatadi.
- Edit’dan keyin li oʻrniga joriy sarlavhali input.edit va Save, Cancel tugmalarini koʻrsatadi.
- Save matnni chetdagi boʻshliqlarsiz saqlaydi. Cancel eski sarlavhaga qaytaradi.
- Maydonda Enter saqlaydi, Escape bekor qiladi.
- Boʻsh sarlavha saqlanmaydi: maydon ochiq qoladi.
- Bir vaqtda faqat bitta vazifa tahrirlanadi: boshqasini boshlash birinchisini saqlamasdan yopadi. Tahrirlanayotgan vazifa id’sini App’da saqlang.
- Bekor qilingan matn qaytib kelmasin: keyingi Edit yana saqlangan sarlavhadan boshlanadi.`,
      checks: checkTexts({
        open: ["Edit joriy sarlavhali maydonni ochadi", "editingId === task.id boʻlganda sarlavha oʻrniga maydon hamda Save va Cancel tugmalarini koʻrsating."],
        save: ["Save va Enter tozalangan sarlavhani saqlaydi", "map bilan tahrirlangan vazifa sarlavhasini almashtiring. Enter uchun onKeyDown’ni tinglang."],
        cancel: ["Cancel va Escape eski sarlavhani saqlaydi va matnni unutadi", "Har safar tahrirlash boshlanganda qoralamani task.title’dan oling."],
        empty: ["Boʻsh sarlavha saqlanmaydi", "draft.trim() boʻsh boʻlsa, save’dan return qiling."],
        one: ["Bir vaqtda faqat bitta vazifa tahrirlanadi", "App’da bitta editingId yetadi: boshqa vazifani ochish uni almashtiradi."],
      }),
    },
    "react-task-priority": {
      title: "Task Manager: muhimlik va muddat",
      description: "Shoshilinch vazifalarni oldinga qoʻying va muddati oʻtganlarini belgilang.",
      learningObjective: "Oʻz tartibingiz boʻyicha saralash, sanalarni taqqoslash va natijani class bilan koʻrsatish.",
      instructions: `TaskBoard tasks va today (2026-05-20 kabi matn) oladi. Bu formatdagi sanalarni matn sifatida < bilan taqqoslash mumkin.
- Har bir vazifa li.task boʻlib, sarlavhasi span.title da, muhimligi badge va priority-high, priority-medium yoki priority-low class’li span’da, muddati time elementida.
- Avval high, keyin medium, keyin low. Bir xil muhimlikda muddati ertaroq boʻlgani oldin turadi.
- Vazifa bajarilmagan va muddati today’dan oldin boʻlsa, u kechikkan. Bugungi muddat kechikkan emas. Kechikkan vazifa li’sida overdue class’i va Overdue yozuvli span.warning bor.
- p.overdue-count, masalan, Overdue: 1 ni koʻrsatadi.
- tasks propini oʻzgartirmang: nusxasini saralang.`,
      checks: checkTexts({
        order: ["Vazifalar muhimlik, keyin muddat boʻyicha saralangan", "[...tasks].sort((a, b) => ORDER[a.priority] - ORDER[b.priority] || a.deadline.localeCompare(b.deadline))"],
        badge: ["Har bir vazifa muhimligi va muddatini koʻrsatadi", "className={`badge priority-${task.priority}`} va <time dateTime={task.deadline}>{task.deadline}</time>."],
        overdue: ["Faqat bugungacha muddati oʻtgan tugamagan vazifalar kechikkan", "const overdue = !task.done && task.deadline < today;"],
        copy: ["tasks propi oʻzgarmagan", "sort oʻzi chaqirilgan arrayni oʻzgartiradi. Avval nusxa oling: [...tasks]."],
      }),
    },
    "react-task-filter-stats": {
      title: "Task Manager: qidiruv va statistika",
      description: "Vazifalarni matn va holat boʻyicha toping va umumiy natijani koʻrsating.",
      learningObjective: "Filtrlangan roʻyxat va statistikani nusxa saqlamasdan bitta state’dan hisoblash.",
      instructions: `State’da faqat tasks, qidiruv matni va holat turadi. Roʻyxatlar va sonlar hisoblanadi.
- input type="search" sarlavha boʻyicha harf katta-kichikligiga qaramay filtrlaydi.
- Uchta tugma: All, Active, Done. Tanlanganida aria-pressed="true", qolganlarida "false". Active — bajarilmagan degani.
- Qidiruv va holat birga ishlaydi. Natija li.task boʻlib, har birida done’ni oʻzgartiradigan checkbox bor.
- p.stats faqat koʻrinayotganlarni emas, barcha vazifalarni hisoblaydi: Total: 4, Done: 1, Active: 3.
- max 100 boʻlgan progress elementi tugagan ulushni, p.percent uni butun son qilib koʻrsatadi: 25%. Vazifa boʻlmasa 0%, hech qachon NaN% emas.
- Hech narsa mos kelmasa, Nothing found matnli p.empty ni koʻrsating.
- App’ni birinchi vazifalarni propdan oladigan qilib yozing: function App({ initial = START }).`,
      checks: checkTexts({
        status: ["Holat tugmalari filtrlaydi va qaysi biri tanlanganini koʻrsatadi", 'status’ni state’da saqlang va tugmalarga aria-pressed={status === "Active"} bering.'],
        search: ["Qidiruv holat bilan birga ishlaydi", "Ikkala shartni bitta filter’da ishlating."],
        stats: ["Statistika barcha vazifalarni qamraydi va checkboxlarga ergashadi", "Filtrlangan roʻyxatdan emas, tasks’dan hisoblang."],
        rounding: ["Foiz butun son, vazifasiz 0%", "total === 0 ? 0 : Math.round((done / total) * 100)"],
        derived: ["Filtrlangan roʻyxat state’da saqlanmagan", "setTasks’ni filtrlangan roʻyxat bilan chaqirmang: uni render paytida oʻzgaruvchida hisoblang."],
      }),
    },
    "react-task-reducer": {
      title: "Task Manager: bitta reducer, saqlangan maʼlumot",
      description: "Barcha oʻzgarishlarni sof reducer’ga koʻchiring va vazifalarni yangilashdan keyin saqlab qoling.",
      learningObjective: "Bogʻliq oʻzgarishlar uchun useReducer ishlatish va state’ni localStorage bilan moslash.",
      instructions: `Koʻp handler bitta state’ni oʻzgartirsa, reducer qoidalarni bir joyga yigʻadi: (state, action) => yangi state.
- tasksReducer(state, action) toʻrtta amalni biladi: { type: "add", id, title }, { type: "toggle", id }, { type: "delete", id } va { type: "clear" } (tugagan vazifalarni olib tashlaydi). Boshqa har qanday type uchun oʻsha state’ni qaytaradi.
- U sof: state’ni ham, uning obyektlarini ham oʻzgartirmaydi va id yaratmaydi.
- App useReducer ishlatadi. Roʻyxat localStorage’dagi tasks kalitidan boshlanadi, hech narsa saqlanmagan yoki matn buzilgan boʻlsa, boʻsh boʻladi.
- Har bir oʻzgarish oʻsha kalit ostida saqlanadi.
- Sahifada bitta input va Add tugmasi bor forma, checkbox va Delete tugmasi bor li.task hamda Clear done tugmasi bor.`,
      checks: checkTexts({
        reducer: ["Reducer add, toggle, delete va clear’ni bajaradi", "Har holatda yangi array qaytaring: [...state, task], state.map(…), state.filter(…)."],
        pure: ["Reducer eski state’da hech narsani oʻzgartirmaydi", "task.done’ni oʻzgartirish oʻrniga { ...task, done: !task.done } ishlating."],
        page: ["Sahifa reducer orqali ishlaydi", 'dispatch({ type: "add", id: crypto.randomUUID(), title: title.trim() }), boshqa tugmalar uchun ham shunga oʻxshash chaqiruvlar.'],
        saved: ["Oʻzgarishlar localStorage’da saqlanadi", 'useEffect(() => { localStorage.setItem("tasks", JSON.stringify(tasks)); }, [tasks]);'],
        restored: ["Saqlangan vazifalar qaytadi, buzilgan maʼlumot ilovani qulatmaydi", "useReducer’ga uchinchi argument bering: localStorage’ni try/catch ichida oʻqiydigan funksiya."],
      }),
    },
    "react-prompt-builder": {
      title: "Prompt konstruktori",
      description: "Besh qismdan yaxshi AI prompt yigʻadigan forma yarating.",
      learningObjective: "Prompt formulasini bilish va forma state’idan matn hosil qilish.",
      instructions: `Yaxshi promptning besh qismi bor: Context, Task, Constraints, Format va Criteria. Ularni PARTS arrayi tasvirlaydi. Formani qoʻlda emas, arraydan quring.
- Har bir qism uchun label va name’i qismning key’i boʻlgan textarea koʻrsating.
- pre.prompt tayyor promptni koʻrsatadi: har bir toʻldirilgan qism uchun Task: Write a Hero component kabi bitta qator. Qatorlarni yangi qator belgisi (\\n) bilan ajrating. Boʻsh qismlarni tashlab keting va matn chetidagi boʻshliqlarni olib tashlang.
- p.progress nechta qism toʻldirilganini koʻrsatadi, masalan 2 / 5.
- Task boʻsh boʻlsa, prompt maʼnosiz: Describe the task matnli p.error ni koʻrsating. Aks holda xato yoʻq.
- Clear tugmasi barcha maydonlarni tozalaydi.`,
      checks: checkTexts({
        fields: ["Besh qismning har biri uchun label’li maydon bor", "PARTS.map((part) => <label key={part.key}>{part.label}<textarea name={part.key} … /></label>)"],
        prompt: ["Prompt toʻldirilgan qismlarni tartib bilan, har birini alohida qatorda birlashtiradi", 'Toʻldirilgan qismlarni filtrlang, `${label}: ${value.trim()}` ga map qiling va join("\\n") bilan birlashtiring.'],
        progress: ["Faqat toʻldirilgan qismlar sanaladi", "Tozalangan matni boʻsh boʻlmagan qismlarni sanang."],
        "task-needed": ["Vazifa boʻlmasa, sahifa uni soʻraydi", "Xatoni faqat task boʻsh paytda koʻrsating."],
        clear: ["Clear har bir maydonni tozalaydi", 'Har bir textarea’ga value={values[part.key] ?? ""} bering va state’ni {} qiling.'],
      }),
    },
    "react-ai-landing": {
      title: "Topshiriqdan landing sahifa",
      description: "IT kompaniya landing sahifasi boʻlimlarini bitta maʼlumot modelidan quring.",
      learningObjective: "Topshiriqni komponentlar daraxti va maʼlumot modeliga aylantirish hamda kichik komponentlarni qayta ishlatish.",
      instructions: `Siz AI yordamchidan reja soʻradingiz, kelishilgan topshiriq mana shu: data obyekti va toʻrtta komponent. Kodni yordamchi ham yoza oladi, lekin har bir talabni oʻzingiz tekshirishingiz kerak.
- Hero title va cta oladi va section.hero qaytaradi: h1 va #contact ga olib boradigan cta class’li havola.
- Services items oladi va section.services qaytaradi: har bir element h3 va p bor article.
- Stats items oladi va dl.stats qaytaradi: har bir element uchun label’i dt da, value’si dd da.
- Testimonials items oladi: har biri matni va ismi cite’da boʻlgan blockquote, bahosi span.stars da yulduzcha bilan, masalan 4 uchun ★★★★☆. Yulduzchalarga 4 of 5 aria-label’ini bering.
- Boʻsh roʻyxat butun boʻlimini yashiradi: komponent null qaytaradi.
- App sahifani data obyektidan yigʻadi va id’si contact boʻlgan section bilan tugatadi.`,
      checks: checkTexts({
        hero: ["Hero sarlavhani va #contact havolasini koʻrsatadi", '<a className="cta" href="#contact">{cta}</a>'],
        services: ["Services va Stats oʻz elementlaridan quriladi", "Ikkalasida ham map ishlating. Stats’da har bir dt va dd juftini key’li div yoki Fragment’ga oʻrang."],
        stars: ["Testimonials iqtibos, ism va yulduzchalarni koʻrsatadi", '"★".repeat(rating) + "☆".repeat(5 - rating)'],
        empty: ["Boʻsh roʻyxat boʻlimini yashiradi", "if (items.length === 0) return null;"],
        page: ["App butun sahifani maʼlumotdan yigʻadi", 'App’da Hero, Services, Stats, Testimonials va <section id="contact"> ni render qiling.'],
      }),
    },
    "react-ai-code-review": {
      title: "AI yozgan kodni tekshiring",
      description: "Kod toʻgʻridek koʻrinadi va ishlaydi, lekin unda beshta xato bor. Toping va tuzating.",
      learningObjective: "Yaratilgan kodga ishonib qoʻymasdan, uni odatiy React xatolariga tekshirish.",
      instructions: `Bu qaydlar ilovasini yordamchi yozgan. U xatosiz ishga tushadi, lekin foydalanuvchilar shikoyat qilmoqda. Imkoniyatlarini olib tashlamasdan tuzating.
- Add baʼzan hech narsa qilmaydi: roʻyxat arrayi joyida oʻzgartirilgan. Yangi array yarating.
- Birinchi qayd oʻchirilgach, bir qaydning izoh maydonidagi matn boshqasida paydo boʻladi: key sifatida indeks ishlatilgan.
- Qayd qolmaganda sahifada No notes matnli p.empty oʻrniga 0 chiqadi.
- p.clock dagi soat borgan sari tez sanaydi: effekt har renderdan keyin yangi interval boshlaydi va eskisini toʻxtatmaydi.
- p.length dagi belgilar soni bir qadam kechikadi: u alohida state’ga eski matndan yoziladi. Uni render paytida hisoblang.
- Sahifani boricha qoldiring: oʻsha class’lar, tugmalar va maydonlar.`,
      checks: checkTexts({
        mutation: ["Add doim yangi qaydni koʻrsatadi", "push oʻrniga setNotes([...notes, newNote])."],
        key: ["Izoh oʻchirishdan keyin oʻz qaydida qoladi", "key={note.id} ishlating."],
        zero: ["Qayd boʻlmasa, sahifada No notes yoziladi", 'Uzunlikni taqqoslang: notes.length > 0 ? <ul>…</ul> : <p className="empty">No notes</p>'],
        clock: ["Soatda bitta interval bor va u oxirida toʻxtatiladi", "Boʻsh dependency array, setSeconds((s) => s + 1) funksional shakli va cleanup’da clearInterval ishlating."],
        length: ["Uzunlik doim yangi", "{text.length} ni koʻrsating va length state’ini oʻchiring."],
      }),
    },
    "react-admin-sidebar": {
      title: "Dashboard: yon panel va yuqori panel",
      description: "Telefonda ham ishlaydigan menyuli admin panel karkasini quring.",
      learningObjective: "Faol sahifani yon panel va kontent orasida ulashish hamda menyuni qulay (accessible) ochish.",
      instructions: `Karkas uch qismdan iborat: Sidebar, Topbar va kontent. Faol sahifa ularning ota komponentida turadi.
- Sidebar — PAGES arrayidagi har bir sahifa uchun bitta tugmasi bor nav. Faol tugmada aria-current="page" bor, boshqalarida bu atribut yoʻq.
- Tugmani bosish sahifani ochadi: uning nomi kontentdagi h1 da koʻrinadi. Boshida Dashboard ochiq.
- Topbar’da telefonlar uchun Menu tugmasi bor. U yon panelni ochadi va yopadi: nav open class’ini oladi yoki yoʻqotadi, tugmada aria-expanded true yoki false boʻladi. Boshida yon panel yopiq.
- Sahifa tanlash yon panelni yopadi.
- Sahifaning istalgan joyida bosilgan Escape ham yon panelni yopadi. Effektda document’ni tinglang va cleanup’da tinglovchini olib tashlang.`,
      checks: checkTexts({
        pages: ["Yon panel barcha sahifalarni sanaydi va ochadi", "PAGES.map((page) => <button key={page} onClick={() => onSelect(page)}>{page}</button>)"],
        current: ["Faqat faol sahifada aria-current bor", 'aria-current={page === active ? "page" : undefined}'],
        menu: ["Menu yon panelni ochadi va yopadi", 'nav’da className={open ? "open" : ""}, tugmada aria-expanded={open}.'],
        closes: ["Sahifa tanlash va Escape yon panelni yopadi", 'Effektda document.addEventListener("keydown", …), sahifa tanlanganda setOpen(false).'],
        cleanup: ["Klaviatura tinglovchisi ilova bilan birga olib tashlanadi", 'return () => document.removeEventListener("keydown", handler);'],
      }),
    },
    "react-data-table": {
      title: "Dashboard: hammasi uchun bitta jadval",
      description: "Oʻquvchilar, kurslar yoki toʻlovlarni koʻrsata oladigan DataTable yozing.",
      learningObjective: "Maʼlumot bilan sozlanadigan komponent loyihalash: ustunlar, qatorlar va ixtiyoriy render funksiyalari.",
      instructions: `Dashboard’da jadval koʻp. DataTable columns, rows va emptyText oladi.
- Ustun — { key, label, render }. Sarlavha qatori label’larni th elementlarida koʻrsatadi. Katak row[key] ni, ustunda render funksiyasi boʻlsa, render(row) natijasini koʻrsatadi.
- Har bir qatorda id bor. Uni key sifatida ishlating.
- Qator boʻlmasa, jadval oʻrniga emptyText matnli p.empty ni koʻrsating.
- Har bir th ichida label yozilgan tugma bor. Bosish qatorlarni shu ustun boʻyicha kichikdan kattaga, keyingisi kattadan kichikka saralaydi. Boshqa ustun yana kichikdan kattaga boshlanadi.
- Saralangan th da aria-sort="ascending" yoki "descending" bor, boshqalarida yoʻq.
- Sonlar son sifatida, matnlar localeCompare bilan taqqoslanadi. rows propini oʻzgartirmang.`,
      checks: checkTexts({
        cells: ["Jadval istalgan ustun va qatorlarni, berilgan joyda render bilan koʻrsatadi", "Har bir qatorda columns boʻyicha map qiling: <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>."],
        empty: ["Qator boʻlmasa, xabar bor, jadval yoʻq", 'Hook’lardan keyin: if (rows.length === 0) return <p className="empty">{emptyText}</p>;'],
        sort: ["Sarlavhani bosish saralaydi, keyingisi tartibni teskari qiladi", "{ key, direction } ni state’da saqlang va rows nusxasini saralang."],
        numbers: ["Sonlar son sifatida saralanadi", 'typeof a === "number" ? a - b : String(a).localeCompare(String(b))'],
        aria: ["aria-sort qaysi ustun qanday saralanganini aytadi", "aria-sort={sort.key === column.key ? sort.direction : undefined}"],
        pure: ["rows propi oʻz tartibini saqlaydi", "[...rows].sort(…)"],
      }),
    },
    "react-admin-students": {
      title: "Dashboard: oʻquvchilar sahifasi",
      description: "Bitta ekranda statistika, qidiruv, ikkita filtr va sahifalangan natijalar.",
      learningObjective: "Bir nechta filtrni sahifalash bilan birlashtirish va ularni mos holda saqlash.",
      instructions: `Sahifa berilgan students bilan ishlaydi. PER_PAGE — 3.
- StatCard label va value oladi va article.stat qaytaradi: label h3 da, value p da. Sahifada ulardan uchtasi bor: Students (hammasi), Active (statusi active) va Average score (barcha oʻquvchilar boʻyicha butun son).
- input type="search" ism boʻyicha harf katta-kichikligiga qaramay filtrlaydi. select name="course" All va kurslarni taklif qiladi. select name="status" All, active va paused’ni taklif qiladi. Barcha filtrlar birga ishlaydi.
- Natijalar tbody qatorlarida, ism birinchi katakda, har sahifada 3 tadan.
- p.page, masalan, Page 1 of 3 ni koʻrsatadi. Previous va Next tugmalari sahifani almashtiradi va chekkalarda oʻchirilgan.
- Istalgan filtr oʻzgarsa, 1-sahifaga qaytiladi. Aks holda qisqa natija mavjud boʻlmagan sahifada yashirinib qolishi mumkin.
- Natija boʻlmasa, No students matnli p.empty va Page 1 of 1 ni koʻrsating.`,
      checks: checkTexts({
        stats: ["Uchta karta barcha oʻquvchilar statistikasini koʻrsatadi", "Filtrlangan roʻyxatdan emas, students’dan hisoblang: Math.round(sum / students.length)."],
        pages: ["Natijalar uchtadan sahifalarga boʻlingan", "filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)"],
        filters: ["Qidiruv, kurs va status birga ishlaydi", "Uch shartni && bilan birlashtiring."],
        "first-page": ["Oʻzgargan filtr 1-sahifaga qaytaradi", "Har bir filtr handler’ida setPage(1) ni chaqiring."],
        empty: ["Natija boʻlmasa ham sahifa tartibda qoladi", "Math.max(1, Math.ceil(filtered.length / PER_PAGE))"],
      }),
    },
    "react-expense-balance": {
      title: "Expense tracker: balans",
      description: "Tranzaksiyalarni koʻrsating va ulardan daromad, xarajat hamda balansni hisoblang.",
      learningObjective: "Maʼlumot modelini tanlash va jami summalarni saqlash oʻrniga undan hisoblash.",
      instructions: `Tranzaksiya — { id, type, amount, category, note }. type income yoki expense, amount esa doim musbat son.
- totals(transactions) ni yozing. U { income, expense, balance } qaytaradi, balance — income minus expense. Boʻsh roʻyxat uchun uchalasi ham 0.
- Summary transactions oladi va uch sonni .income, .expense va .balance da koʻrsatadi. Balans noldan past boʻlsa, .balance da negative class’i ham bor.
- TransactionList har bir tranzaksiyani li.transaction qilib koʻrsatadi: izohi span.note da, summasi span.amount da: daromad uchun +500000, xarajat uchun -75000.
- Tranzaksiya boʻlmasa, TransactionList No transactions yet matnli p.empty ni koʻrsatadi.
- App berilgan maʼlumot bilan ikkalasini koʻrsatadi.`,
      checks: checkTexts({
        totals: ["totals daromad va xarajatlarni qoʻshib chiqadi", "type boʻyicha filtrlang va summalarni 0 dan boshlab reduce bilan qoʻshing."],
        summary: ["Summary uch sonni koʻrsatadi", "const { income, expense, balance } = totals(transactions);"],
        negative: ["Noldan past balans belgilanadi", 'className={balance < 0 ? "balance negative" : "balance"}'],
        list: ["Roʻyxat izohlar va ishorali summalarni koʻrsatadi", 'Daromad oldiga "+", xarajat oldiga "-" qoʻying.'],
        empty: ["Boʻsh roʻyxatda xabar bor", "TransactionList’da transactions.length’ni tekshiring."],
      }),
    },
    "react-expense-form": {
      title: "Expense tracker: tranzaksiya qoʻshish",
      description: "Notoʻgʻri maʼlumotni rad etadigan forma bilan daromad va xarajat qoʻshing.",
      learningObjective: "Forma matnini songa xavfsiz aylantirish va state’ni oʻzgartirishdan oldin tekshirish.",
      instructions: `Maydon qiymati doim matn: "50" + "20" — "5020". Summa state’ga tushishidan oldin uni Number bilan aylantiring.
- Formada select name="type" (avval expense, keyin income), input name="amount", input name="note" va Add tugmasi bor. Maydonlar boshqariladigan.
- Yangi tranzaksiya roʻyxat boshiga tushadi: avvalgidek span.note va span.amount bor li.transaction (+100 yoki -100).
- p.balance balansni son qilib koʻrsatadi, masalan Balance: 350. U Balance: 0 dan boshlanadi.
- Summa 0 dan katta son boʻlishi, izoh boʻsh boʻlmasligi kerak (boʻshliqlar hisoblanmaydi). Aks holda hech narsa qoʻshilmaydi va har bir xato maydon uchun p.error chiqadi: avval summa, keyin izoh uchun.
- Balansdan katta xarajat bitta p.error bilan rad etiladi: Not enough money.
- Qoʻshgandan keyin summa va izoh yana boʻsh, xatolar yoʻq.`,
      checks: checkTexts({
        add: ["Daromad va xarajat balansni son sifatida oʻzgartiradi", "const value = Number(amount); va array boshiga { id, type, amount: value, note: note.trim() } ni qoʻshing."],
        validation: ["Notoʻgʻri summa va boʻsh izoh rad etiladi", 'Number.isFinite(value) && value > 0 va note.trim() !== "".'],
        limit: ["Balansdan katta xarajat rad etiladi", "Xarajat qoʻshishdan oldin summani balans bilan taqqoslang."],
        clear: ["Maydonlar qoʻshgandan keyin tozalanadi, xatodan keyin saqlanadi", "Summa va izohni faqat tranzaksiya qoʻshilganda tozalang."],
      }),
    },
    "react-expense-manager": {
      title: "Expense tracker: tahrirlash, kategoriyalar, saqlash",
      description: "Tracker’ni yakunlang: qoʻshish va tahrirlash uchun bitta forma, kategoriya statistikasi va saqlangan maʼlumot.",
      learningObjective: "Bitta formani ikki ish uchun ishlatish hamda tahrir, statistika va saqlashni mos tutish.",
      instructions: `Bu qism faqat xarajatlar bilan ishlaydi: { id, amount, category, note }. CATEGORIES berilgan.
- Formada input name="amount", select name="category" va input name="note" bor. Tugmasi Add deb, xarajat tahrirlanayotganda Save deb yoziladi.
- li.expense izoh, summa hamda Edit va Delete tugmalarini koʻrsatadi. Edit formani xarajat bilan toʻldiradi. Saqlash uni roʻyxatdagi oʻz oʻrnida oʻzgartiradi: ikkinchi qator yoʻq, id oʻsha.
- Tahrirlanayotgan xarajatni oʻchirish tahrirlashni tugatadi: forma boʻsh va yana Add deydi.
- li.category xarajati bor har bir kategoriya statistikasini koʻrsatadi: nomi, summasi va ulushi, masalan food: 75 (75%). Eng katta summa birinchi. Ulushni yaxlitlang.
- select name="filter" All va kategoriyalarni taklif qiladi va statistikani emas, roʻyxatni filtrlaydi.
- Summa 0 dan katta boʻlishi kerak, aks holda hech narsa saqlanmaydi.
- Xarajatlar localStorage’da expenses kaliti ostida turadi.`,
      checks: checkTexts({
        storage: ["Xarajatlar saqlanadi va yangilashdan keyin qaytadi", "localStorage’ni useState’ning boshlangʻich qiymatida oʻqing va [expenses] li effektda yozing."],
        edit: ["Edit formani toʻldiradi, Save oʻsha xarajatni oʻzgartiradi", "Formani va editingId’ni oʻrnating. Yuborishda editingId null boʻlmasa, xarajatlarni map qiling."],
        delete: ["Delete xarajatni va uning tahririni tugatadi", "Oʻchirilgan id editingId’ga teng boʻlsa, forma va editingId’ni tozalang."],
        statistics: ["Kategoriyalar qoʻshilgan, saralangan va ulushi bilan koʻrsatilgan", "reduce bilan guruhlang, summa boʻyicha saralang va Math.round((sum / total) * 100) ishlating."],
        filter: ["Filtr roʻyxatni oʻzgartiradi, statistikani emas", "Faqat roʻyxatni render qilishda filtrlang."],
      }),
    },
    "react-catalog-load": {
      title: "Katalog: API’dan mahsulotlar",
      description: "Mahsulotlarni skeleton, xato ekrani va qayta urinish tugmasi bilan yuklang.",
      learningObjective: "Soʻrovning har bir holatini foydalanuvchiga nima boʻlayotganini tushuntiradigan qilib koʻrsatish.",
      instructions: `/api/products { id, title, category, price, rating } obyektlari arrayi bilan javob beradi.
- Yuklanayotganda uchta div.skeleton koʻrsating. Ular kartalar oʻrnini band qiladi, shuning uchun sahifa sakramaydi.
- ProductCard product oladi va article.product qaytaradi: nomi h3 da, narxi p.price da $120 koʻrinishida, kategoriyasi span.badge da.
- Xato (yomon status yoki tarmoq yoʻqligi) role="alert" bilan Could not load products ni va mahsulotlarni qayta yuklaydigan Try again tugmasini koʻrsatadi.
- Boʻsh javob xato emas: The catalog is empty matnli p.empty ni koʻrsating.
- Bir vaqtda sahifada ulardan faqat bittasi turadi.`,
      checks: checkTexts({
        skeleton: ["Mahsulotlar kelguncha uchta skeleton koʻrinadi", '{status === "loading" && [1, 2, 3].map((n) => <div className="skeleton" key={n} />)}'],
        card: ["ProductCard nomi, narxi va kategoriyasini koʻrsatadi", '<p className="price">${product.price}</p>: JSX’da dollar belgisi oddiy matn.'],
        error: ["Xatolar tushuntirilgan, skeleton yoʻqolgan", "response.ok’ni tekshiring va tarmoq xatolarini tuting."],
        retry: ["Try again mahsulotlarni yuklaydi", "Statusni yana loading qiling va soʻrovni takrorlang."],
        empty: ["Boʻsh katalogning oʻz xabari bor", "products.length’ni faqat muvaffaqiyatli javobdan keyin tekshiring."],
      }),
    },
    "react-catalog-filters": {
      title: "Katalog: qidiruv, kategoriya, saralash",
      description: "Tashrif buyuruvchiga mahsulotlarni saralash, filtrlash va bir bosishda boshidan boshlash imkonini bering.",
      learningObjective: "Bitta state obyekti va uni qoʻllaydigan sof funksiya asosida filtr panelini qurish.",
      instructions: `Mantiqni sof funksiya qilib, sahifani uning atrofida yozing. Mahsulotlar /api/products dan keladi.
- applyFilters(products, { query, category, sort }) yangi array qaytaradi. query nom ichida, harf katta-kichikligi va chetdagi boʻshliqlarga qaramay qidiradi. category — all yoki biror kategoriya. sort — none (asl tartib), cheap (avval arzoni), expensive (avval qimmati) yoki rating (avval bahosi yuqorisi). U products’ni hech qachon oʻzgartirmaydi.
- Sahifada input type="search", select name="category" (all va yuklangan mahsulotlar kategoriyalari) va toʻrt qiymatli select name="sort" bor.
- Har bir koʻrinadigan mahsulot nomi h3 da boʻlgan article.product.
- p.count 5 products ni, bitta uchun 1 product ni koʻrsatadi.
- Mos kelmasa, No products match matnli p.empty va uch maydonni tiklaydigan Clear filters tugmasini koʻrsating.
- Mahsulotlar kelguncha p.loading koʻrinsin, son koʻrinmasin.`,
      checks: checkTexts({
        function: ["applyFilters qidiradi, filtrlaydi va saralaydi", "Soʻrov va kategoriya uchun filter, keyin yangi arrayni tanlangan tartibda sort qiling."],
        pure: ["applyFilters berilgan arrayga tegmaydi", "filter allaqachon yangi array yaratadi, usiz [...products] ishlating."],
        page: ["Uchta boshqaruv roʻyxat va sonni oʻzgartiradi", "const visible = applyFilters(products, filters);"],
        categories: ["Kategoriyalar maʼlumotdan olingan", '["all", ...new Set(products.map((p) => p.category))]'],
        clear: ["Clear filters sahifani tiklaydi", "setFilters(NO_FILTERS)"],
      }),
    },
    "react-catalog-favorites": {
      title: "Katalog: tafsilot va sevimlilar",
      description: "Mahsulotni oʻz manzilida oching va sevimlilarni har bir sahifada saqlang.",
      learningObjective: "Yuklangan maʼlumot va sevimlilarni route’lar orasida ulashish hamda sevimlilarni yangilashdan keyin saqlab qolish.",
      instructions: `Mahsulotlarni App’da bir marta yuklang va sahifalar bilan ulashing. Ilovani BrowserRouter bilan oʻrang.
- / har bir mahsulotni /products/{id} ga Link va sevimli tugmasi bor article.product qilib koʻrsatadi.
- /products/:id nomni h1 da, narxni $120 koʻrinishida, bahoni p.rating da va sevimli tugmasini koʻrsatadi. Nomaʼlum id Product not found yozuvli h1 ni koʻrsatadi.
- /favorites faqat sevimlilarni oʻsha kartalar bilan yoki No favorites yet matnli p.empty ni koʻrsatadi.
- Sevimli tugmasining class’i favorite, matni ♡ yoki ♥, aria-pressed qiymati false yoki true. Barcha sahifalar uchun bitta komponent yetadi.
- nav har bir sahifada bor: Catalog va Favorites havolalari. Undagi span.favorites-count sevimlilar sonini koʻrsatadi.
- Sevimlilar id’larini localStorage’da favorites kaliti ostida saqlang.
- Mahsulotlar yuklanayotganda p.loading ni koʻrsating, toki mavjud mahsulot topilmadi deyilmasin.`,
      checks: checkTexts({
        detail: ["Mahsulot roʻyxatdan ham, toʻgʻridan-toʻgʻri manzilidan ham ochiladi", "products.find((product) => product.id === Number(id))"],
        unknown: ["Nomaʼlum mahsulot yuklanishdan keyin topilmadi deyiladi", "Yoʻq mahsulotni faqat mahsulotlar yuklangandan keyin tekshiring."],
        favorite: ["Yurakcha roʻyxatda ham, mahsulot sahifasida ham ishlaydi", "id’larni App’da saqlang va tugmaga isFavorite hamda onToggle uzating."],
        page: ["Sevimlilar sahifasi va sanagich ergashadi", "/favorites uchun mahsulotlarni id’lar boʻyicha filtrlang."],
        stored: ["Sevimlilar yangilashdan keyin qoladi, mahsulotlar bir marta yuklanadi", "id’larni localStorage’da oʻqing va yozing, soʻrovni App’da saqlang."],
      }),
    },
    "react-news-home": {
      title: "Yangiliklar platformasi: bosh sahifa va kategoriyalar",
      description: "Yangiliklarni yuklang va asosiy yangilikni, qolganlarini hamda har bir kategoriya uchun sahifani koʻrsating.",
      learningObjective: "Yakuniy loyihaning birinchi qadamida routing, yuklash va roʻyxatlarni birlashtirish.",
      instructions: `Yoʻnalishning yakuniy loyihasi. /api/news { id, title, category, summary } obyektlari arrayi bilan javob beradi.
- / birinchi maqolani h2 va summary’si bor article.lead qilib, qolganlarini h3 li article.news-card qilib koʻrsatadi.
- /category/:name faqat shu kategoriya yangiliklarini, asosiy yangiliksiz, article.news-card qilib, kategoriya nomi yozilgan h1 ostida koʻrsatadi.
- nav’da Home NavLink’i (end bilan) va maʼlumotda bor har bir kategoriya uchun bittadan NavLink bor.
- Yangiligi yoʻq kategoriya No news in this category matnli p.empty ni koʻrsatadi.
- Yuklanayotganda p.loading, xatodan keyin role="alert" koʻrinsin. Yangiliklarni har sahifada emas, bir marta yuklang.`,
      checks: checkTexts({
        home: ["Bosh sahifada bitta asosiy yangilik, qolganlari karta", "const [lead, ...rest] = news;"],
        menu: ["Menyu kategoriyalardan qurilgan, bitta element faol", "[...new Set(news.map((item) => item.category))].map((name) => <NavLink to={`/category/${name}`} …>)"],
        category: ["Kategoriya sahifasida faqat uning yangiliklari bor", "useParams().name boʻyicha filtrlang."],
        empty: ["Nomaʼlum kategoriya yangilik yoʻqligini aytadi", "Filtrlangan roʻyxat uzunligini tekshiring."],
        request: ["Yangiliklar bir marta yuklanadi, xato koʻrsatiladi", "Soʻrovni route’lardan yuqorida, App’da saqlang."],
      }),
    },
    "react-news-article": {
      title: "Yangiliklar platformasi: maqola sahifasi",
      description: "Har bir maqolani oʻz manzilidan yuklang va eski savolga kechikkan javobni hech qachon koʻrsatmang.",
      learningObjective: "Effektni route parametriga bogʻlash va eskirgan javoblarni eʼtiborsiz qoldirish.",
      instructions: `API’da har bir maqolaning oʻz manzili bor: /api/news/1 { id, title, category, summary, text } bilan javob beradi.
- /article/:id shu maqolani yuklaydi va sarlavhani h1 da, matnni p.text da koʻrsatadi.
- Maqola yuklanayotganda oldingi maqola emas, p.loading koʻrinsin.
- 404 javobi Article not found yozuvli h1 ni koʻrsatadi. Boshqa har qanday xato role="alert" ni koʻrsatadi.
- Maqola ostidagi Previous va Next havolalari qoʻshni id’larga olib boradi. 1-id da Previous, 4-id da Next yoʻq.
- Javoblar notoʻgʻri tartibda kelishi mumkin. Tashrif buyuruvchi sekin maqoladan tezkoriga oʻtsa, kechikkan javob ekrandagi maqolani almashtirmasligi kerak. AbortController yoki effekt cleanup’ida ignore oʻzgaruvchisini ishlating.
- Bekor qilingan soʻrov xato emas.`,
      checks: checkTexts({
        load: ["Manzildagi maqola yuklanadi va koʻrsatiladi", "[id] li effektda fetch(`/api/news/${id}`)."],
        links: ["Previous va Next maqolalar orasida yuradi", "Havolalarni faqat Number(id) > 1 va Number(id) < LAST_ID boʻlganda koʻrsating."],
        race: ["Kechikkan javob joriy maqolani hech qachon almashtirmaydi", "let ignore = false; … if (!ignore) setArticle(data); … return () => { ignore = true; };"],
        errors: ["Topilmadi va boshqa xatolar har xil ekran", "response.status === 404 ni response.ok’dan oldin tekshiring."],
      }),
    },
    "react-news-comments": {
      title: "Yangiliklar platformasi: izohlar",
      description: "Izohlarni API’dan oʻqing va oʻquvchi matnini yoʻqotmasdan yangisini yuboring.",
      learningObjective: "POST bilan maʼlumot yuborish, takroriy bosishlarni toʻsish va muvaffaqiyatsiz soʻrovdan tiklanish.",
      instructions: `/api/comments GET’ga { id, author, text } obyektlari arrayi bilan, POST’ga saqlangan izoh bilan javob beradi.
- Izohlarni li.comment qilib koʻrsating: muallif strong’da, matn span.text da. p.total, masalan, 2 comments ni koʻrsatadi.
- Formada input name="author", textarea name="text" va Send tugmasi bor.
- fetch bilan yuboring: metod POST, Content-Type application/json header’i va JSON.stringify({ author, text }) bilan tuzilgan body, ikkalasi chetdagi boʻshliqlarsiz.
- Yuborilayotganda tugma oʻchirilgan va Sending… deydi. Shu paytdagi ikkinchi yuborish hech narsa yubormaydi.
- Muvaffaqiyatli javobdan keyin javobdagi izohni (unda id bor) roʻyxat oxiriga qoʻshing va matnni tozalang. Muallif qoladi.
- Xatodan keyin role="alert" ni koʻrsating va oʻquvchi yozgan hamma narsani saqlang. Keyingi muvaffaqiyatli urinish alert’ni olib tashlaydi.
- Boʻsh maydonlar hech narsa yubormaydi.`,
      checks: checkTexts({
        list: ["Izohlar yuklangan va sanalgan", "Effektda /api/comments ni bir marta soʻrang."],
        post: ["Yangi izoh JSON qilib yuboriladi va javobdan qoʻshiladi", 'fetch("/api/comments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ author: author.trim(), text: text.trim() }) })'],
        sending: ["Yuborish paytida tugma toʻsilgan, ikkinchi yuborish hech narsa qilmaydi", "sending’ni state’da saqlang: if (sending) return; va disabled={sending}."],
        failure: ["Muvaffaqiyatsiz soʻrov matnni saqlaydi va uni takrorlash mumkin", "Maydonni faqat muvaffaqiyatli javobdan keyin tozalang, sending’ni finally’da false qiling."],
        empty: ["Boʻsh maydonlar hech narsa yubormaydi", "Yuborishdan oldin ikkala tozalangan qiymatni tekshiring."],
      }),
    },
    "react-news-platform": {
      title: "Yangiliklar platformasi: yakuniy ilova",
      description: "Hammasini birlashtiring: route’lar, jonli maʼlumot, qidiruv, saqlanganlar va mavzu.",
      learningObjective: "Butun ilovani context va custom hook’lar bilan tashkil qilish.",
      instructions: `Oxirgi topshiriq yoʻnalishdagi hamma narsani ishlatadi. /api/news da yangiliklar roʻyxati bor.
- useNews() ni yozing: u roʻyxatni yuklaydigan va { news, status } qaytaradigan hook, status — loading, error yoki ready.
- useLocalStorage(key, initial) ni bir marta yozing va ham mavzu (kaliti theme, light yoki dark), ham saqlanganlar (kaliti bookmarks, id’lar) uchun ishlating.
- Mavzu va saqlanganlarni sahifalarga context orqali bering: sahifalar ular uchun props olmaydi.
- main class’i light yoki dark. Theme tugmasi uni almashtiradi.
- / input type="search" ni va mos yangiliklarni article.news-card qilib koʻrsatadi: /news/{id} ga Link va Bookmark tugmasi, saqlangan boʻlsa Remove bookmark.
- /news/:id sarlavhani h1 da, qisqa mazmunni p.summary da va oʻsha tugmani koʻrsatadi. Nomaʼlum id Not found yozuvli h1 ni koʻrsatadi.
- /bookmarks saqlangan yangiliklarni oʻsha kartalar bilan yoki No bookmarks matnli p.empty ni koʻrsatadi.
- header’da Home va Bookmarks (2) havolalari bor, qavsda saqlanganlar soni.
- Boshqa har qanday manzil Not found yozuvli h1 ni koʻrsatadi. Yuklanayotganda p.loading, xatodan keyin role="alert" koʻrinsin.`,
      checks: checkTexts({
        hooks: ["useNews va useLocalStorage oʻz-oʻzicha ishlaydi", "useNews news va status’ni state’da saqlaydi va soʻrovni effektda boshlaydi."],
        search: ["Bosh sahifa yangiliklarni qidiradi va birini ochadi", "Home sahifasida sarlavha boʻyicha filtrlang va /news/{id} ga havola qiling."],
        bookmarks: ["Saqlanganlar har bir sahifada ishlaydi va yangilashdan keyin qoladi", "id’larni useLocalStorage ishlatadigan BookmarksProvider’da saqlang."],
        theme: ["Mavzu almashadi, sahifalar orasida qoladi va saqlanadi", 'ThemeProvider’da useLocalStorage("theme", "light") ni ishlating.'],
        "not-found": ["Nomaʼlum yangilik va manzillar Not found ni koʻrsatadi", '<Route path="*"> ishlating va yuklangandan keyin find natijasini tekshiring.'],
        context: ["Ilova context va oʻz hook’larini ishlatadi", "Mavzu va saqlanganlar uchun createContext, ikkalasi uchun useLocalStorage chaqiring."],
      }),
    },
  },
};

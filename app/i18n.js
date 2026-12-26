/* Tłumaczenia Gym Diary. Kluczem jest tekst polski; tu tylko wersja angielska. */
(function () {
const EN = {
  // nagłówek, nawigacja, lista
  'Rodzaj ćwiczenia': 'Exercise type',
  'Ciężar × powt.': 'Weight × reps',
  'Masa ciała': 'Bodyweight',
  'Na czas': 'Timed',
  'sek.': 'sec',
  'Czas w sekundach, seria': 'Time in seconds, set',
  'Najdłuższy czas w serii (s)': 'Longest time in a set (s)',
  'Dodaj ćwiczenia': 'Add exercises',
  '+ Nowe ćwiczenie': '+ New exercise',
  'Szukaj ćwiczenia': 'Search exercises',
  'Wszystkie': 'All',
  'Dodaj zaznaczone': 'Add selected',
  'Dodaj zaznaczone ({0})': 'Add selected ({0})',
  'z planu': 'from a plan',
  'już w treningu': 'already in workout',
  'Nic nie pasuje. Dodaj je jako nowe ćwiczenie.': 'Nothing matches. Add it as a new exercise.',
  'Dostępna nowa wersja {0}': 'New version {0} available',
  'Ta wersja jest wymagana — zaktualizuj aplikację.': 'This version is required — please update the app.',
  'Pobierz': 'Download',
  'Zapytaj osobę, od której masz aplikację.': 'Ask the person you got the app from.',
  'Później': 'Later',
  'Nowa wersja zainstaluje się na obecną — treningi zostaną.': 'The new version installs over the current one — your workouts stay.',
  'Dodaj do bazy': 'Add to library',
  'Trening od znajomego': "Friend's workout",
  'Dodano do bazy treningów.': 'Added to your workout library.',
  'Nowy trening': 'New workout',
  '+ Pusty trening': '+ Empty workout',
  'Moje plany': 'My plans',
  'Gotowe': 'Done',
  'Edytuj': 'Edit',
  'Nazwa planu': 'Plan name',
  'Ostatnie treningi': 'Recent workouts',
  'Tu pojawią się Twoje treningi z tytułem i zapisane plany. Zapisany trening możesz dodać do bazy przyciskiem „+ Plan”.': 'Your titled workouts and saved plans will appear here. Add a saved workout to the library with the “+ Plan” button.',
  'Zapisz jako plan': 'Save as plan',
  'np. Obwód A': 'e.g. Circuit A',
  'Plan zapamięta ćwiczenia, opisy, liczbę serii i tryb. Ciężary podpowie z ostatniego treningu.': 'The plan keeps exercises, descriptions, number of sets and mode. Weights are suggested from your last workout.',
  'Zapisz plan': 'Save plan',
  'Zapisano plan „{0}”.': 'Plan “{0}” saved.',
  '+ Plan': '+ Plan',
  'Zdjęcie maszyny': 'Machine photo',
  'Najpierw wpisz nazwę ćwiczenia.': 'Enter the exercise name first.',
  'Brak zdjęcia. Zrób zdjęcie maszyny, żeby łatwiej ją rozpoznać następnym razem.': 'No photo yet. Take a photo of the machine to recognise it easily next time.',
  'Zrób zdjęcie': 'Take photo',
  'Z galerii': 'From gallery',
  'Usuń zdjęcie': 'Delete photo',
  'Zapisano zdjęcie.': 'Photo saved.',
  'Nie udało się wczytać zdjęcia.': 'Could not load the photo.',
  'Jako wiadomość': 'As a message',
  'Tekst do WhatsAppa, SMS-a, Messengera. Bez zdjęć.': 'Text for WhatsApp, SMS, Messenger. No photos.',
  'Jako plik ZIP ze zdjęciami': 'As a ZIP file with photos',
  'Do maila lub komunikatora. Zdjęcia maszyn: {0}.': 'For email or a messenger. Machine photos: {0}.',
  'Nie udało się przygotować pliku.': 'Could not prepare the file.',
  'Przygotowuję plik…': 'Preparing the file…',
  'kopia': 'backup',
  'Wczytano trening ze zdjęciami: {0}.': 'Workout loaded, photos: {0}.',
  'Wczytano treningi: {0}, zdjęcia: {1}.': 'Workouts loaded: {0}, photos: {1}.',
  'To nie jest plik z Gym Diary.': 'This is not a Gym Diary file.',
  'Wczytaj plik ZIP': 'Load ZIP file',
  'Treningi są zapisane w pamięci telefonu. Odinstalowanie aplikacji je usuwa — przed tym zapisz kopię.': 'Workouts are stored on your phone. Uninstalling the app deletes them — save a backup first.',
  'Zapisz kopię do pliku (ze zdjęciami)': 'Save backup to a file (with photos)',
  'Wczytaj plik kopii': 'Load backup file',
  'Albo jako tekst (bez zdjęć):': 'Or as text (no photos):',
  'Zamknij': 'Close',
  'Pomożesz ulepszyć aplikację?': 'Help improve the app?',
  'Czy Gym Diary może wysyłać anonimowe statystyki użycia? Tylko liczby: ile treningów, jak długie, z jakich funkcji korzystasz. Bez nazw ćwiczeń, ciężarów i danych osobowych.': 'May Gym Diary send anonymous usage statistics? Numbers only: how many workouts, how long, which features you use. No exercise names, weights or personal data.',
  'Tak, zgadzam się': 'Yes, I agree',
  'Nie': 'No',
  'Prywatność': 'Privacy',
  'Wysyłaj anonimowe statystyki użycia': 'Send anonymous usage statistics',
  'Tylko liczby: ile treningów, jak długie, z jakich funkcji korzystasz. Bez nazw ćwiczeń, ciężarów, tytułów i danych osobowych. Możesz to wyłączyć w każdej chwili.': 'Numbers only: how many workouts, how long, which features you use. No exercise names, weights, titles or personal data. You can turn this off at any time.',
  'Klasyczny': 'Classic',
  'Obwód': 'Circuit',
  'Przerwa po serii': 'Rest after a set',
  'Przerwa po rundzie': 'Rest after a round',
  'Ciężar w kolejnej rundzie': 'Weight in the next round',
  'Powtórzenia w kolejnej rundzie': 'Reps in the next round',
  'zwiększ': 'increase',
  'zmniejsz': 'decrease',
  'bez zmian': 'no change',
  'To tylko propozycje — każdą wartość możesz zmienić w trakcie.': 'These are only suggestions — you can change any value during the workout.',
  'Po każdej serii stuknij jej numer — ruszy minutnik przerwy.': 'After each set tap its number — the rest timer will start.',
  'Runda {0}': 'Round {0}', 'Runda {0} ukończona': 'Round {0} done', '+ Dodaj ćwiczenia z bazy': '+ Add exercises from library', '+ Nowy plan': '+ New plan', '+ Ułóż nowy plan z bazy ćwiczeń': '+ Build a new plan from your exercises', 'Barki': 'Shoulders', 'Baza jest pusta. Dodaj pierwsze ćwiczenie przyciskiem powyżej.': 'The library is empty. Add your first exercise with the button above.', 'Bez treningu od 4 tygodni: {0}.': 'Not trained in 4 weeks: {0}.', 'Biceps': 'Biceps', 'Brzuch': 'Abs', 'Cardio': 'Cardio', 'Całe ciało': 'Full body', 'Dodaj co najmniej jedno ćwiczenie.': 'Add at least one exercise.', 'Dodaj je do bazy i ułóż z nich plan. Potem zaczniesz trening jednym stuknięciem.': 'Add them to your library and build a plan. Then start a workout with one tap.', 'Dodaj zdjęcie maszyny': 'Add machine photo', 'Dodaj ćwiczenia z bazy — wybierzesz kilka naraz.': 'Add exercises from your library — you can pick several at once.', 'Edytuj plan': 'Edit plan', 'Edytuj ćwiczenie': 'Edit exercise', 'Klatka': 'Chest', 'Liczby to serie każdego ćwiczenia. Ciężary podpowie ostatni trening.': 'Numbers are sets per exercise. Weights are suggested from your last workout.', 'Mniej serii': 'Fewer sets', 'Moje ćwiczenia': 'My exercises', 'Na pewno usunąć?': 'Delete for sure?', 'Nazwa': 'Name', 'Nic nie pasuje.': 'Nothing matches.', 'Nogi': 'Legs', 'Nowe ćwiczenie': 'New exercise', 'Nowy plan': 'New plan', 'Nowy rekord!': 'New record!', 'Otwórz bazę ćwiczeń ›': 'Open exercise library ›', 'Partie ciała': 'Body parts', 'Partie ciała — ostatnie 4 tygodnie': 'Body parts — last 4 weeks', 'Plan o tej nazwie już istnieje.': 'A plan with this name already exists.', 'Plecy': 'Back', 'Pokaż na liście wyboru': 'Show in the picker', 'Pośladki': 'Glutes', 'Przypisz partie ciała ćwiczeniom w Ustawienia → Moje ćwiczenia, a tu zobaczysz, które partie trenujesz najczęściej.': 'Assign body parts to exercises in Settings → My exercises, and you will see here which parts you train most.', 'Rekordy osobiste': 'Personal records', 'Stacje (w tej kolejności)': 'Stations (in this order)', 'Triceps': 'Triceps', 'Ukryj na liście wyboru': 'Hide from the picker', 'Ukryto. Historia ćwiczenia zostaje.': 'Hidden. The exercise history stays.', 'Usunięto plan.': 'Plan deleted.', 'Usunięto ćwiczenie.': 'Exercise deleted.', 'Usuń plan': 'Delete plan', 'Usuń z planu': 'Remove from plan', 'Ułóż plan z ćwiczeń z bazy, a potem zaczynaj z niego trening jednym stuknięciem.': 'Build a plan from your exercises, then start a workout from it with one tap.', 'W ostatnich 4 tygodniach nie było ćwiczeń z przypisanymi partiami.': 'No exercises with assigned body parts in the last 4 weeks.', 'Więcej serii': 'More sets', 'Wolisz najpierw wpisać swoje ćwiczenia?': 'Prefer to enter your exercises first?', 'Wpisz nazwę planu.': 'Enter a plan name.', 'Wpisz nazwę ćwiczenia.': 'Enter an exercise name.', 'Wpisz ćwiczenia z góry, dodaj zdjęcia i partie ciała.': 'Enter exercises in advance, add photos and body parts.', 'Wszystkie partie': 'All body parts', 'Wyżej': 'Move up', 'Zapisano plan. Najpierw zakończ trening, który trwa.': 'Plan saved. Finish your current workout first.', 'Zapisano ćwiczenie „{0}”.': 'Saved exercise “{0}”.', 'Zapisz': 'Save', 'Zdjęcie maszyny dodasz po zapisaniu.': 'You can add a machine photo after saving.', 'Zmiana nazwy obejmie całą historię ({0}).': 'Renaming updates the whole history ({0}).', 'Zmień zdjęcie maszyny': 'Change machine photo', 'jeszcze nie ćwiczone': 'not done yet', 'już w planie': 'already in plan', 'np. Wyciskanie hantli': 'e.g. Dumbbell press', 'np. siedzisko 4, oparcie 2': 'e.g. seat 4, backrest 2', 'ukryte': 'hidden', 'z bazy': 'from library', 'Ćwiczenia': 'Exercises', 'Ćwiczenie znów jest na liście wyboru.': 'The exercise is back in the picker.', 'Ćwiczenie „{0}” już istnieje. Stuknij „Zapisz” jeszcze raz, żeby połączyć historię obu ćwiczeń.': 'Exercise “{0}” already exists. Tap “Save” again to merge the history of both exercises.', 'Ćwiczenie „{0}” już jest w bazie. Stuknij „Zapisz” jeszcze raz, żeby je zaktualizować.': 'Exercise “{0}” is already in the library. Tap “Save” again to update it.', '▶ Zapisz i zacznij': '▶ Save and start', '🏆 Nowy rekord: {0} — {1}': '🏆 New record: {0} — {1}', '← Ustawienia': '← Settings', 'Wpisz ćwiczenia z góry, dodaj opis ustawień, zdjęcie maszyny i partie ciała. Potem wybierzesz je w każdym treningu i planie.': 'Enter exercises in advance, add settings notes, a machine photo and body parts. Then pick them in any workout or plan.', '← Wróć': '← Back', 'Dziś': 'Today', 'start {0}': 'start {0}', 'start zapisze się sam': 'start time recorded automatically', 'Zmień': 'Change', 'Dodaj Gym Diary do ekranu początkowego': 'Add Gym Diary to your Home Screen', 'W Safari stuknij „Udostępnij” (kwadrat ze strzałką), potem „Do ekranu początkowego”. Aplikacja otworzy się jak zwykła, bez paska przeglądarki, i będzie działać bez internetu. Treningi zostają w telefonie.': 'In Safari tap Share (the square with an arrow), then “Add to Home Screen”. The app will open like a normal app, without the browser bar, and work offline. Your workouts stay on the phone.', 'Rozumiem': 'Got it', 'Ustawienia': 'Settings', 'Ustawienia treningu': 'Workout settings', 'Ustawienia ›': 'Settings ›', 'przerwa po rundzie': 'rest after a round', 'przerwa po serii': 'rest after a set', 'kolejna runda: ciężar {0}, powt. {1}': 'next round: weight {0}, reps {1}', 'Rodzaj treningu': 'Workout type', 'Tak zacznie się każdy nowy trening.': 'Every new workout starts this way.', 'Serie jednego ćwiczenia, przerwa po każdej serii.': 'Sets of one exercise, rest after each set.', 'Stacja po stacji bez przerw, przerwa po całej rundzie.': 'Station after station without breaks, rest after the whole round.', 'Zmiany obejmą też trening, który masz otwarty.': 'Changes also apply to the workout you have open.', 'Przerwy i propozycje obejmą też trwający trening. Rodzaj treningu zmieni się od następnego.': 'Rests and suggestions also apply to the current workout. The workout type changes from the next one.', 'Jak zacząć': 'How to start', 'Dodaj ćwiczenia przyciskiem „+ Ćwiczenie” na dole.': 'Add exercises with “+ Exercise” at the bottom.', 'Gdy zaczynasz, stuknij „Start treningu”.': 'When you begin, tap “Start workout”.', 'Na koniec „Pauza”, a potem „Zakończ” — trening się zapisze.': 'At the end tap “Pause”, then “Finish” — the workout is saved.', 'Jedziemy dalej czy kończymy?': 'Keep going or finish?', 'Kolejna runda ▶': 'Next round ▶', 'Zakończ trening': 'Finish workout', 'wersja {0}': 'version {0}',
  'Stacja {0}/{1}': 'Station {0}/{1}',
  'Dalej ▶': 'Next ▶',
  'Przerwa': 'Rest',
  'Przerwa po rundzie {0}': 'Rest after round {0}',
  'Pomiń': 'Skip',
  'Koniec przerwy!': 'Rest over!',
  'Wpisz powtórzenia.': 'Enter reps.',
  'Opis / ustawienie maszyny': 'Description / machine setting',
  'Seria zrobiona': 'Set done',
  'R': 'R',
  'Nazwa stacji, np. Wyciskanie na maszynie': 'Station name, e.g. Machine chest press',
  '−15 s': '−15 s',
  '+15 s': '+15 s',
  'obwód': 'circuit',
  'Treningi': 'Workouts', 'Statystyki': 'Stats', 'Trening w toku': 'Workout in progress', 'Twoje treningi': 'Your workouts',
  '+ Nowy trening': '+ New workout', '▶ Start treningu': '▶ Start workout', '⏸ Pauza': '⏸ Pause', '▶ Wznów': '▶ Resume', '■ Zakończ': '■ Finish', 'Pauza': 'Paused', 'Gotowy — dodaj ćwiczenia i kliknij Start': 'Ready — add exercises and tap Start', 'Start – auto': 'Start – auto', 'przerwy': 'breaks', '+ Dopisz trening z przeszłości': '+ Log a past workout',
  'Wklej trening od znajomego': "Paste a friend's workout", 'Wklej całą wiadomość z treningiem': 'Paste the whole message with the workout',
  'Pokaż trening': 'Show workout', 'ostatni': 'last', 'Zapisuj treningi i patrz, czy idziesz do przodu': 'Log your workouts and see if you are progressing',
  '<div class="empty"><h2>Pierwszy trening?</h2><p>Kliknij „Nowy trening” i dodaj ćwiczenia. Gdy zaczynasz — „Start” (zapiszę godzinę). W trakcie możesz dać „Pauzę”, a na koniec „Zakończ”. Przy kolejnym razie zobaczysz na szaro, ile zrobiłeś poprzednio.</p></div>':
    '<div class="empty"><h2>First workout?</h2><p>Tap “New workout” and add your exercises. When you begin, tap “Start” (I will record the time). You can “Pause” along the way and “Finish” at the end. Next time you will see in grey what you did last time.</p></div>',
  'Trening': 'Workout', 'bez ćwiczeń': 'no exercises', 'ćw.': 'ex.', 'Usuń trening': 'Delete workout',
  'Najpierw zakończ trening w toku.': 'Finish the workout in progress first.',
  // edycja
  '← Lista': '← List', 'Usuń': 'Delete', 'Udostępnij': 'Share', 'Trening trwa': 'Workout running', 'Tytuł treningu': 'Workout title',
  'Nazwa treningu': 'Workout name', 'Data': 'Date', 'Start': 'Start', 'Koniec': 'End', 'Koniec – auto': 'End – auto',
  '+ Dodaj kolejne ćwiczenie': '+ Add another exercise', '+ Ćwiczenie': '+ Exercise', 'Dodaj ćwiczenie': 'Add exercise',
  '■ Zakończ trening': '■ Finish workout', 'Zapisz trening': 'Save workout', 'Anuluj trening': 'Cancel workout',
  'Na pewno? Kliknij jeszcze raz': 'Sure? Tap again', 'Porzucić zmiany? Kliknij jeszcze raz': 'Discard changes? Tap again',
  'Wczytaj ćwiczenia z ostatniego treningu': 'Load exercises from the last workout',
  'Ostatnią serię wpisałeś o {0}. Zapomniałeś zakończyć trening?': 'Your last set was logged at {0}. Forgot to finish the workout?',
  'Zakończ o {0}': 'Finish at {0}', 'Ostatnio': 'Last time', 'Wpisz jak ostatnio': 'Same as last time',
  '<p class="last">Nowe ćwiczenie — brak poprzednich wyników.</p>': '<p class="last">New exercise — no previous results.</p>',
  'Nazwa ćwiczenia, np. Wyciskanie hantli': 'Exercise name, e.g. Dumbbell press', 'Nazwa ćwiczenia': 'Exercise name', 'Usuń ćwiczenie': 'Delete exercise',
  'powt.': 'reps', 'vs ostatnio': 'vs last', 'Ciężar, seria': 'Weight, set', 'Powtórzenia, seria': 'Reps, set', 'Usuń serię': 'Delete set', '+ Seria': '+ Set',
  ' p.': ' r.', '= tak samo': '= same',
  '<p class="last">Dodaj pierwsze ćwiczenie poniżej albo wybierz tytuł, żeby wczytać ćwiczenia z poprzedniego razu.</p>':
    '<p class="last">Add the first exercise below, or pick a title to load exercises from last time.</p>',
  'Wybierz datę.': 'Pick a date.', 'Część serii nie ma powtórzeń — nie zostaną zapisane. Kliknij jeszcze raz, żeby zapisać.': 'Some sets have no reps — they will not be saved. Tap again to save.',
  'Nie udało się zapisać: ': 'Could not save: ', 'błąd': 'error',
  // statystyki
  'Obecność — ostatnie 12 tygodni': 'Attendance — last 12 weeks', 'Progres ćwiczeń': 'Exercise progress',
  'treningów łącznie': 'workouts in total', 'w tym miesiącu': 'this month', 'średnio na tydzień (8 tyg.)': 'per week on average (8 wks)',
  ' z rzędu z treningiem': ' in a row with a workout', 'średni czas treningu': 'average workout time', 'łącznie na siłowni': 'total at the gym',
  'Najczęściej: ': 'Most often: ', 'Brak danych': 'No data', 'Zapisz pierwszy trening, a tu pojawią się statystyki.': 'Save your first workout and stats will appear here.',
  'Jeszcze za wcześnie na ocenę': 'Too early to judge', 'Potrzebuję co najmniej 3 treningów z tym samym ćwiczeniem w ciągu 8 tygodni, żeby ocenić progres.': 'I need at least 3 workouts with the same exercise within 8 weeks to judge progress.',
  'Twój progres jest dobry': 'Your progress is good', 'Progres jest mieszany': 'Progress is mixed', 'Za mało progresu': 'Not enough progress',
  'Do przodu idzie {0} z {1}.': '{0} of {1} are moving forward.',
  ' Trenujesz średnio {0}× w tygodniu — 2–4 treningi tygodniowo zwykle dają szybszy progres.': ' You train {0}× a week on average — 2–4 workouts a week usually give faster progress.',
  ' Przy stagnacji pomaga dokładanie powtórzeń przy tym samym ciężarze, a potem mały skok ciężaru (np. +2,5 kg).': ' When stuck, add reps at the same weight first, then make a small weight jump (e.g. +2.5 kg).',
  'Za mało danych': 'Not enough data', 'Dobry progres': 'Good progress', 'Powolny progres': 'Slow progress', 'Stagnacja': 'Plateau', 'Spadek': 'Decline',
  'ostatnio': 'last', 'szac. max': 'est. max', 'od początku': 'since start', 'tempo': 'rate', 'tydz.': 'wk',
  'Wykres progresu': 'Progress chart', 'Najwięcej powtórzeń w serii': 'Most reps in a set', 'Szacowany ciężar maksymalny z najlepszej serii (kg)': 'Estimated max weight from the best set (kg)',
  'Jak to liczę: z każdego treningu biorę najlepszą serię ćwiczenia i przeliczam ją na szacowany ciężar maksymalny (wzór Epleya: ciężar × (1 + powtórzenia ÷ 30)); przy ćwiczeniach bez obciążenia liczę najwięcej powtórzeń. Tempo to trend z ostatnich 8 tygodni. Około 0,5% tygodniowo i więcej to dobry progres przy regularnych treningach — u zaawansowanych naturalnie bywa wolniej.':
    'How it works: from each workout I take the best set of an exercise and convert it to an estimated one-rep max (Epley formula: weight × (1 + reps ÷ 30)); for bodyweight exercises I use the most reps. The rate is the trend over the last 8 weeks. About 0.5% a week or more is good progress with regular training — advanced lifters naturally progress slower.',
  'Kopia zapasowa': 'Backup', 'Treningi są zapisane w pamięci telefonu. Odinstalowanie aplikacji je usuwa — przed tym skopiuj kopię i zachowaj ją np. w notatce.': 'Workouts are stored on your phone. Uninstalling the app deletes them — copy a backup first and keep it, e.g. in a note.',
  'Kopiuj wszystkie treningi': 'Copy all workouts', 'Wczytaj kopię (wklej tekst)': 'Restore a backup (paste text)', 'Wczytaj': 'Restore',
  'Skopiowano. Wklej np. do notatki.': 'Copied. Paste it e.g. into a note.', 'Zaznaczyłem tekst w polu — skopiuj go ręcznie.': 'I selected the text in the box — copy it manually.',
  'Wczytano': 'Restored', 'To nie wygląda na kopię z tej aplikacji.': 'This does not look like a backup from this app.',
  // udostępnianie, usuwanie
  'Usunięto trening': 'Deleted workout', 'Cofnij': 'Undo', 'Przywrócono.': 'Restored.', 'Nie udało się usunąć.': 'Could not delete.',
  'bez tytułu': 'untitled',
  'Masz aplikację Gym Diary? Przytrzymaj tę wiadomość → Udostępnij → Gym Diary (albo skopiuj ją i w aplikacji wybierz „Wklej trening od znajomego”).':
    'Have the Gym Diary app? Long-press this message → Share → Gym Diary (or copy it and choose “Paste a friend\'s workout” in the app).',
  'Trening: ': 'Workout: ', 'Udostępnij trening': 'Share workout', 'Skopiowano — wklej znajomemu w wiadomości.': 'Copied — paste it to a friend in a message.',
  'Nie udało się udostępnić.': 'Could not share.', 'Nie znalazłem treningu w tym tekście.': 'No workout found in this text.',
  'Nie znalazłem treningu — wklej całą wiadomość.': 'No workout found — paste the whole message.',
  'Otrzymany trening': 'Received workout', '+ Dodaj do treningu w toku': '+ Add to workout in progress', '▶ Zrób ten trening teraz': '▶ Do this workout now',
  'Zapisz w historii': 'Save to history', 'Odrzuć': 'Dismiss',
  '„Zrób teraz” wpisze te ćwiczenia z ciężarami do edycji. „Zapisz w historii” doda trening z jego datą do Twojej listy i statystyk.':
    '“Do now” fills in these exercises with weights for you to edit. “Save to history” adds the workout with its date to your list and stats.',
  'Dodano trening do historii.': 'Workout added to history.', 'Nie udało się zapisać.': 'Could not save.'
};
const PLEN = { 'ćwiczenie': ['exercise', 'exercises'], 'runda': ['round', 'rounds'], 'trening': ['workout', 'workouts'], 'seria': ['set', 'sets'], 'tydzień': ['week', 'weeks'], 'ocenianego ćwiczenia': ['rated exercise', 'rated exercises'] };
let lang = 'pl';
try { lang = localStorage.getItem('gymlog.lang') || ((navigator.language || 'pl').toLowerCase().startsWith('pl') ? 'pl' : 'en'); } catch {}
const I = window.I18N = {
  EN, PLEN,
  get lang() { return lang; },
  loc: () => lang === 'en' ? 'en-GB' : 'pl-PL',
  tr(s, ...a) { let r = (lang === 'en' && EN[s] != null) ? EN[s] : s; a.forEach((v, i) => { r = r.split('{' + i + '}').join(v); }); return r; },
  set(l) { lang = l; try { localStorage.setItem('gymlog.lang', l); } catch {} I.applyStatic(); },
  // tłumaczy stały tekst z index.html (oryginał zapamiętany, więc można wrócić do PL)
  applyStatic() {
    document.documentElement.lang = lang;
    const skip = new Set(['libf', 'libl', 'pebox', 'setlinks', 'prs', 'parts', 'stepbar', 'setbox', 'modeinfo', 'install', 'update', 'sheet-body', 'sheet-title', 'consent', 'modes', 'cfg', 'runner', 'rest-label', 'rest-time', 'livelabel', 'resumebtn', 'l-start', 'list', 'exs', 'incoming', 'tiles', 'weeks', 'wkl', 'overall', 'chartbox', 'progs', 'chips', 'loadbox', 'forgot', 'titles', 'sum', 'msg', 'flash', 'bkmsg', 'pastemsg', 'timer', 'resume-time', 'resume-title', 'l-end', 'save', 'del', 'back']);
    const walk = el => {
      if (el.id && skip.has(el.id)) return;
      if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'DATALIST') return;
      for (const a of ['placeholder', 'aria-label']) if (el.hasAttribute && el.hasAttribute(a)) {
        const k = el.dataset['i18n' + a.replace('-', '')] ??= el.getAttribute(a);
        el.setAttribute(a, I.tr(k));
      }
      for (const n of el.childNodes) {
        if (n.nodeType === 3) { const t = n.__pl ??= n.nodeValue; const k = t.trim(); if (k && EN[k] != null) n.nodeValue = t.replace(k, I.tr(k)); }
        else if (n.nodeType === 1) walk(n);
      }
    };
    walk(document.body);
  }
};
})();

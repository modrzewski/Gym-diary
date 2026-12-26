/*
 * Warstwa danych aplikacji.
 *
 * Cała reszta aplikacji (app.js) rozmawia wyłącznie z obiektem window.Store
 * przez ten sam zestaw metod:
 *
 *   subscribe(callback)   -> callback(listaTreningów) przy każdej zmianie; zwraca funkcję wypisania
 *   save(trening)         -> zapisuje / nadpisuje jeden trening (po polu id)
 *   remove(id)            -> usuwa trening
 *   importMany(lista)     -> scala kopię zapasową (po id), zwraca liczbę dodanych/zmienionych
 *   loadDraft()/saveDraft(d) -> trening w toku (zawsze lokalnie, żeby nic nie zginęło bez internetu)
 *
 * Dziś działa LocalStore (pamięć telefonu). Żeby przejść na logowanie + Firestore,
 * wystarczy dopisać FirestoreStore z tymi samymi metodami (szkic na dole pliku)
 * i podmienić ostatnią linijkę. app.js nie wymaga zmian.
 *
 * Model danych jednego treningu (dokument):
 * {
 *   id: "lq3k2a9xk1",            // unikalne id
 *   date: "2026-12-20",          // data lokalna
 *   title: "Barki",              // tytuł treningu
 *   start: "18:05",              // godzina rozpoczęcia
 *   end: "19:20",                // godzina zakończenia
 *   created: 1766250300000,      // ms
 *   updated: 1766254800000,      // ms
 *   exercises: [
 *     { name: "Wyciskanie żołnierskie",
 *       sets: [ { w: 40, r: 10, t: 1766250600000 }, ... ] }   // w = kg (0 = bez obciążenia), r = powtórzenia, t = kiedy wpisano serię
 *   ]
 * }
 */
(function () {
  const KEY = 'gymlog.sessions.v1';
  const DRAFT = 'gymlog.draft.v1';
  const PLANS = 'gymlog.plans.v1';
  const EXL = 'gymlog.exlib.v1';

  function readJSON(k, fallback) {
    try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
  }

  function LocalStore() {
    let list = readJSON(KEY, []);
    if (!Array.isArray(list)) list = [];
    let plans = readJSON(PLANS, []); if (!Array.isArray(plans)) plans = [];
    let exl = readJSON(EXL, []); if (!Array.isArray(exl)) exl = [];
    const saveExl = () => { try { localStorage.setItem(EXL, JSON.stringify(exl)); } catch (e) { throw new Error('Brak miejsca w pamięci telefonu'); } };
    const savePlans = () => { try { localStorage.setItem(PLANS, JSON.stringify(plans)); } catch (e) { throw new Error('Brak miejsca w pamięci telefonu'); } };
    const subs = new Set();
    const emit = () => subs.forEach(f => f(list.slice()));
    const persist = () => {
      try { localStorage.setItem(KEY, JSON.stringify(list)); }
      catch (e) { throw new Error('Brak miejsca w pamięci telefonu'); }
      emit();
    };
    // Prosimy system, żeby nie czyścił danych aplikacji przy braku miejsca.
    try { navigator.storage?.persist?.(); } catch {}

    return {
      kind: 'local',
      subscribe(f) { subs.add(f); f(list.slice()); return () => subs.delete(f); },
      async save(s) {
        const i = list.findIndex(x => x.id === s.id);
        if (i < 0) list.push(s); else list[i] = s;
        persist();
      },
      async remove(id) { list = list.filter(x => x.id !== id); persist(); },
      async importMany(arr) {
        let n = 0;
        for (const s of arr) {
          if (!s || !s.id || !s.date || !Array.isArray(s.exercises)) continue;
          const i = list.findIndex(x => x.id === s.id);
          if (i < 0) list.push(s); else list[i] = s;
          n++;
        }
        persist();
        return n;
      },
      // baza treningów (plany): { id, name, mode, cfg?, exercises: [{ name, note?, sets: liczba }] }
      listPlans() { return plans.slice(); },
      // baza ćwiczeń: { k (nazwa małymi literami), name, type, note, parts: [], hidden }
      listExercises() { return exl.slice(); },
      async saveExercise(x) { const i = exl.findIndex(y => y.k === x.k); if (i < 0) exl.push(x); else exl[i] = x; saveExl(); },
      async removeExercise(k) { exl = exl.filter(y => y.k !== k); saveExl(); },
      async savePlan(p) { const i = plans.findIndex(x => x.id === p.id); if (i < 0) plans.push(p); else plans[i] = p; savePlans(); },
      async removePlan(id) { plans = plans.filter(x => x.id !== id); savePlans(); },
      loadDraft() { return readJSON(DRAFT, null); },
      saveDraft(d) {
        try { d ? localStorage.setItem(DRAFT, JSON.stringify(d)) : localStorage.removeItem(DRAFT); } catch {}
      }
    };
  }

  /*
   * ---- Szkic na przyszłość: logowanie + Firestore ----
   *
   * Struktura w Firestore:  users/{uid}/workouts/{id}   (jeden dokument = jeden trening)
   * Reguły bezpieczeństwa:  zobacz plik firestore.rules w katalogu projektu.
   *
   * function FirestoreStore(firestore, uid) {
   *   const col = collection(firestore, 'users', uid, 'workouts');
   *   const local = LocalStore();            // trening w toku dalej trzymamy lokalnie
   *   return {
   *     kind: 'firestore',
   *     subscribe(f) { return onSnapshot(col, snap => f(snap.docs.map(d => ({ ...d.data(), id: d.id })))); },
   *     save(s)      { return setDoc(doc(col, s.id), s); },
   *     remove(id)   { return deleteDoc(doc(col, id)); },
   *     async importMany(arr) { const b = writeBatch(firestore); arr.forEach(s => b.set(doc(col, s.id), s)); await b.commit(); return arr.length; },
   *     loadDraft: local.loadDraft, saveDraft: local.saveDraft
   *   };
   * }
   *
   * Firestore ma wbudowaną pamięć offline (enableIndexedDbPersistence / persistentLocalCache),
   * więc aplikacja dalej będzie działać na siłowni bez zasięgu.
   * Przy pierwszym logowaniu: Store.importMany(dane z LocalStore) przeniesie dotychczasowe treningi na konto.
   */

  window.Store = LocalStore();
})();

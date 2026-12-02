// ============================================================
// firebase.js — Configuration et initialisation Firebase
// Agnyra — projet Firebase dédié (chantier multi-tenant, point 1)
// ============================================================

const FIREBASE_CONFIG = {
  apiKey:            "AIzaSyAdKgOOKSklOYiud8mC4VSBUUhT1HWNlJ0",
  authDomain:        "belenos-611bd.firebaseapp.com",
  projectId:         "belenos-611bd",
  storageBucket:     "belenos-611bd.firebasestorage.app",
  messagingSenderId: "503376077615",
  appId:             "1:503376077615:web:638bac385c2cc3bfa477da"
};

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";
import {
  getFirestore, initializeFirestore, persistentLocalCache, persistentSingleTabManager,
  collection, doc, getDoc, getDocs, getDocFromCache, getDocsFromCache, setDoc, updateDoc, deleteDoc,
  query, where, orderBy, onSnapshot, serverTimestamp, increment,
  enableNetwork, disableNetwork, writeBatch
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js";
import {
  getAuth, signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged,
  signInAnonymously
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";

const app  = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

let db;
try {
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentSingleTabManager({ forceOwnership: false })
    })
  });
} catch (e) {
  console.warn("Persistence hors-ligne indisponible:", e?.message);
  db = getFirestore(app);
}

const COLLECTIONS = {
  CONFIG:        "config",
  EQUIPES:       "equipes",
  SECTEURS:      "secteurs",
  PASSAGES:      "passages",
  ADMINS:        "admins",
  PINS:          "pins",         // { pin } → { equipeId } : le code est l'identifiant du document
  JOURNAL:       "journal",      // traçabilité des corrections et suppressions
  ORGANISATIONS: "organisations" // une caserne par document, le slug (ex. "pacy") sert d'ID
};

// Caserne à laquelle rattacher les nouvelles données (chantier multi-tenant,
// point 2 : secteurs/équipes/passages portent un organisationId).
// TODO (chantier multi-tenant, point 3) : remplacer cette constante figée par
// la caserne identifiée à la connexion. Pour l'instant, une seule caserne
// existe (Pacy-sur-Eure, slug "pacy") donc la valeur reste fixe.
const ORGANISATION_ACTUELLE = "pacy";

const fsCollection = (name)          => collection(db, name);
const fsDoc        = (path, ...id)   => doc(db, path, ...id);
// ── Écritures tolérantes au réseau faible ────────────────────────
// Le SDK Firestore ne résout une écriture (setDoc/updateDoc/deleteDoc/commit) qu'à l'accusé du serveur.
// Sans réseau, ou avec un réseau qui accroche, la promesse reste « en attente » indéfiniment alors que
// l'écriture est DÉJÀ enregistrée sur l'appareil (cache persistant) : les écouteurs la voient aussitôt et
// elle part d'elle-même au retour du réseau. Mesuré avec le vrai SDK, serveur injoignable : addDoc non
// résolu après 8 s, getDoc non résolu après 12 s, getDocs résolu après ~8 s, lecture du cache en 4 ms.
// L'interface attendait donc l'accusé (bouton bloqué sur « … », risque de doublon si on retapait).
// `ecritureLocale` rend la main dès l'accusé du serveur, ou après DELAI_ECRITURE_MS (tout de suite si le
// navigateur se sait hors ligne) : l'écriture reste suivie, comptée « en attente », et un refus tardif du
// serveur (règles, données invalides) est signalé par `surEchecEcriture` au lieu d'être perdu.
const DELAI_ECRITURE_MS = 2000;
const DELAI_LECTURE_MS  = 1000;
let _ecrituresEnAttente = 0;
const _ecouteursAttente = new Set(), _ecouteursLenteur = new Set(), _ecouteursEchec = new Set();
const _signaler = (ensemble, ...args) => ensemble.forEach(cb => { try { cb(...args); } catch (e) { console.warn(e); } });
const _abonnement = (ensemble) => (cb) => { ensemble.add(cb); return () => ensemble.delete(cb); };
const nbEcrituresEnAttente = () => _ecrituresEnAttente;
const surEcrituresEnAttente = _abonnement(_ecouteursAttente);   // cb(nombre) à chaque changement
const surEcritureLente      = _abonnement(_ecouteursLenteur);   // cb() : une écriture n'a pas été confirmée tout de suite
const surEchecEcriture      = _abonnement(_ecouteursEchec);     // cb(erreur) : refus du serveur après coup

function ecritureLocale(promesse, delai = DELAI_ECRITURE_MS) {
  _ecrituresEnAttente++; _signaler(_ecouteursAttente, _ecrituresEnAttente);
  let rendu = false, minuteur = null;
  return new Promise((resolve, reject) => {
    const terminer = () => { _ecrituresEnAttente--; _signaler(_ecouteursAttente, _ecrituresEnAttente); };
    minuteur = setTimeout(() => {
      if (rendu) return;
      rendu = true; _signaler(_ecouteursLenteur); resolve(undefined);
    }, isOnline() ? delai : 0);
    promesse.then(
      (v) => { terminer(); if (!rendu) { rendu = true; clearTimeout(minuteur); resolve(v); } },
      (e) => {
        terminer();
        if (!rendu) { rendu = true; clearTimeout(minuteur); reject(e); }
        else _signaler(_ecouteursEchec, e);
      });
  });
}

// Lecture qui se rabat sur le cache local quand le serveur tarde (réseau faible) ou que le navigateur se
// sait hors ligne. Réservée aux recherches faites AVANT une écriture (passage existant, secteur) : le cache
// de l'équipier est tenu à jour par ses écouteurs. Jamais pour une lecture d'affichage en bloc (tableau de
// bord, exports) : un cache partiel y donnerait des totaux faux.
async function lireAvecRepli(serveur, cache, delai = DELAI_LECTURE_MS) {
  if (!isOnline()) return cache();
  const pServeur = serveur();
  pServeur.catch(() => {});                       // pas d'erreur non gérée si on a déjà répondu depuis le cache
  const REPLI = Symbol("repli");
  const r = await Promise.race([pServeur, new Promise(res => setTimeout(() => res(REPLI), delai))]);
  if (r !== REPLI) return r;
  try { return await cache(); } catch (e) { return pServeur; }   // pas en cache : on attend le serveur
}

// Lot d'écritures atomique : tout est écrit ou rien, y compris hors ligne (rejoué à la reconnexion).
function fsLot() {
  const lot = writeBatch(db);
  return {
    ajouter(col, data) { const ref = doc(collection(db, col)); lot.set(ref, { ...data, createdAt: serverTimestamp() }); return ref.id; },
    modifier(col, id, data) { lot.update(doc(db, col, id), { ...data, updatedAt: serverTimestamp() }); },
    supprimer(col, id) { lot.delete(doc(db, col, id)); },
    valider() { return ecritureLocale(lot.commit()); }
  };
}

const fsAdd        = async (col, data) => {
  const ref = doc(collection(db, col));           // identifiant connu tout de suite, sans attendre le serveur
  await ecritureLocale(setDoc(ref, { ...data, createdAt: serverTimestamp() }));
  return ref;
};
const fsSet        = (col, id, data) => ecritureLocale(setDoc(doc(db, col, id), { ...data, updatedAt: serverTimestamp() }, { merge: true }));
const fsUpdate     = (col, id, data) => ecritureLocale(updateDoc(doc(db, col, id), { ...data, updatedAt: serverTimestamp() }));
const fsDelete     = (col, id)       => ecritureLocale(deleteDoc(doc(db, col, id)));
const _versDoc     = (s) => s.exists() ? { id: s.id, ...s.data() } : null;
const fsGet        = async (col, id) => _versDoc(isOnline() ? await getDoc(doc(db, col, id)) : await getDocFromCache(doc(db, col, id)));
const fsGetAll     = async (col)     => { const s = isOnline() ? await getDocs(collection(db, col)) : await getDocsFromCache(collection(db, col)); return s.docs.map(d => ({ id: d.id, ...d.data() })); };
const fsQuery      = async (col, ...constraints) => {
  const q = query(collection(db, col), ...constraints);
  const s = isOnline() ? await getDocs(q) : await getDocsFromCache(q);
  return s.docs.map(d => ({ id: d.id, ...d.data() }));
};
// Variantes « rapides » pour les recherches faites avant une écriture (voir lireAvecRepli)
const fsGetRapide  = async (col, id) => _versDoc(await lireAvecRepli(() => getDoc(doc(db, col, id)), () => getDocFromCache(doc(db, col, id))));
const fsQueryRapide = async (col, ...constraints) => {
  const q = query(collection(db, col), ...constraints);
  const s = await lireAvecRepli(() => getDocs(q), () => getDocsFromCache(q));
  return s.docs.map(d => ({ id: d.id, ...d.data() }));
};
const fsListen     = (col, cb, ...constraints) => {
  const q = constraints.length ? query(collection(db, col), ...constraints) : collection(db, col);
  return onSnapshot(q, snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};
const fsListenDoc  = (col, id, cb) =>
  onSnapshot(doc(db, col, id), snap => cb(snap.exists() ? { id: snap.id, ...snap.data() } : null));

// ── Caserne courante (chantier multi-tenant) ─────────────────────
// État partagé, alimenté par app.js à chaque connexion/changement de
// caserne. Permet à secteurs.js/tournee.js/historique.js de filtrer
// leurs lectures par organisationId sans dépendre de APP (propre à
// app.js) ni faire remonter ce paramètre dans des dizaines d'appels.
let _organisationCourante = null;
const definirOrganisationCourante = (id) => { _organisationCourante = id; };
const organisationCourante = () => _organisationCourante;

// Variantes de fsGetAll/fsListen filtrées sur la caserne courante — à
// utiliser pour toute lecture de secteurs/équipes/passages/pins qui ne
// serait pas déjà restreinte par un identifiant plus précis (equipeId,
// secteurId...). Sans ce filtre, changer de caserne dans l'interface ne
// change rien à ce qui s'affiche : les données de toutes les casernes
// restent mélangées.
const fsGetAllOrg  = (col)     => fsQuery(col, where("organisationId", "==", organisationCourante()));
const fsListenOrg  = (col, cb) => fsListen(col, cb, where("organisationId", "==", organisationCourante()));

// ── Session technique ────────────────────────────────────────
// Les règles Firestore exigent une session. Les équipiers (code PIN) n'ont
// pas de compte : on leur ouvre une session anonyme Firebase, ce qui permet
// aux règles de refuser tout accès direct à l'API hors de l'application.
let _sessionEnCours = null;
async function assurerSession() {
  if (auth.currentUser) return auth.currentUser;
  if (_sessionEnCours) return _sessionEnCours;
  _sessionEnCours = signInAnonymously(auth)
    .then(r => { _sessionEnCours = null; return r.user; })
    .catch(e => {
      _sessionEnCours = null;
      console.error("Session anonyme refusée :", e?.code || e);
      throw e;
    });
  return _sessionEnCours;
}

const estAnonyme = () => !!auth.currentUser?.isAnonymous;

const loginGoogle      = () => signInWithPopup(auth, googleProvider);
const getLoginRedirect = () => Promise.resolve(null);
const logoutGoogle     = () => signOut(auth);
const onAuth           = (cb) => onAuthStateChanged(auth, cb);

async function isAdmin(email) {
  if (!email) return false;
  const snap = await getDoc(doc(db, COLLECTIONS.ADMINS, String(email).trim().toLowerCase()));
  return snap.exists();
}

// Caserne rattachée à un compte admin (chantier multi-tenant, point 3).
// Pas de saisie supplémentaire pour l'admin : son compte Google suffit,
// la caserne est lue sur son document admins/{email}. À défaut de champ
// organisationId (compte créé avant ce chantier), on retombe sur la
// caserne unique actuelle.
async function obtenirOrganisationAdmin(email) {
  if (!email) return null;
  const snap = await getDoc(doc(db, COLLECTIONS.ADMINS, String(email).trim().toLowerCase()));
  if (!snap.exists()) return null;
  return snap.data()?.organisationId || ORGANISATION_ACTUELLE;
}

// Un super-admin gère la plateforme (onboarding de casernes), pas une
// caserne fixe — il doit la choisir à chaque session (voir
// afficherChoixCaserneAdmin() dans app.js) plutôt que de se voir imposer
// le repli "pacy" de obtenirOrganisationAdmin().
async function estSuperAdminEmail(email) {
  if (!email) return false;
  const snap = await getDoc(doc(db, COLLECTIONS.ADMINS, String(email).trim().toLowerCase()));
  return snap.exists() && snap.data()?.superAdmin === true;
}

// ── Accès administrateurs (page Configuration) ──
// Un accès = un document admins/{e-mail en minuscules} = { email, organisationId, grantedAt, grantedBy }. Les règles Firestore
// (firestore.rules) laissent un admin lister, ajouter et retirer ceux de SA caserne (jamais un super-admin, jamais lui-même) ;
// un super-admin gère toutes les casernes. Ces écritures sont directes, sans file hors ligne : l'admin doit savoir tout de
// suite si les règles les acceptent ou les refusent. Elles exigent donc le réseau et échouent au bout de 12 s.
const normaliserEmailAdmin = (e) => String(e || "").trim().toLowerCase();
const emailAdminValide = (e) => /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/.test(e);
async function operationAdmin(operation) {
  if (!isOnline()) throw new Error("Connexion requise pour gérer les accès");
  let minuteur;
  const delai = new Promise((_, refus) => { minuteur = setTimeout(() => refus(new Error("Le réseau est trop lent, réessaie dans un instant")), 12000); });
  try { return await Promise.race([operation(), delai]); } finally { clearTimeout(minuteur); }
}
// [{ id, email, organisationId, superAdmin, grantedAt, grantedBy }], triés par caserne puis e-mail. Un super-admin lit
// toute la collection ; un admin ne peut lire que sa caserne (les règles exigent le filtre).
async function listerAdmins({ superAdmin = false, organisationId = null } = {}) {
  const requete = superAdmin
    ? collection(db, COLLECTIONS.ADMINS)
    : query(collection(db, COLLECTIONS.ADMINS), where("organisationId", "==", organisationId));
  const snap = await operationAdmin(() => getDocs(requete));
  return snap.docs.map(d => {
    const v = d.data();
    return { id: d.id, email: v.email || d.id, organisationId: v.organisationId || null, superAdmin: v.superAdmin === true,
             grantedAt: v.grantedAt || null, grantedBy: v.grantedBy || null };
  }).sort((a, b) => (a.organisationId || "").localeCompare(b.organisationId || "") || a.email.localeCompare(b.email));
}
async function ajouterAdmin({ email, organisationId, par = null }) {
  const id = normaliserEmailAdmin(email);
  if (!emailAdminValide(id)) throw new Error("Adresse e-mail invalide");
  if (!organisationId) throw new Error("Caserne inconnue");
  await operationAdmin(() => setDoc(doc(db, COLLECTIONS.ADMINS, id),
    { email: id, organisationId, grantedAt: new Date().toISOString(), grantedBy: par }, { merge: true }));
  return id;
}
async function retirerAdmin(email, { moi = null } = {}) {
  const id = normaliserEmailAdmin(email);
  if (!id) throw new Error("Adresse e-mail manquante");
  if (id === normaliserEmailAdmin(moi)) throw new Error("Tu ne peux pas retirer ton propre accès");
  await operationAdmin(() => deleteDoc(doc(db, COLLECTIONS.ADMINS, id)));
}

// Connexion par code PIN, scopée à une caserne (chantier multi-tenant,
// point 3 — code caserne saisi explicitement). La clé du document dans
// /pins combine caserne + PIN ("<organisationId>_<pin>") : deux casernes
// peuvent donc réutiliser le même code à 4 chiffres. ⚠️ Les règles actuelles
// (accès équipier temporairement ouvert, voir firestore.rules) autorisent
// "list" sur /pins à toute session authentifiée : les codes ne sont PAS
// énumérables seulement une fois la Cloud Function équipier déployée.
//
// Reste en Firestore direct (plan gratuit Spark), pas de Cloud Function :
// tant qu'une seule caserne est réellement active, un équipier ne peut
// de toute façon accéder qu'aux données de sa propre caserne (il n'y en
// a pas d'autre en usage). Le cloisonnement équipier robuste par jeton
// personnalisé (functions/verifierCodeEquipe, chantier 4 volet équipier)
// reste prêt mais non branché — à réactiver ici avant qu'une 2e caserne
// devienne réellement active en parallèle (nécessite le plan Blaze).
async function loginPin(organisationId, pin) {
  const ref = await fsGet(COLLECTIONS.PINS, `${organisationId}_${pin}`);
  if (!ref || !ref.equipeId) {
    // Repli sur l'ancien stockage, le temps que la migration soit faite
    const legacy = await fsQuery(COLLECTIONS.EQUIPES, where("pin", "==", pin), where("organisationId", "==", organisationId));
    return legacy.length ? legacy[0] : null;
  }
  const equipe = await fsGet(COLLECTIONS.EQUIPES, ref.equipeId);
  return equipe || null;
}

// ── Organisations (chantier multi-tenant, point 1) ──────────────
// Une organisation = une caserne. Le slug (ex. "pacy") sert d'ID de document :
// ça permet une lecture directe lors de l'identification par code caserne
// (chantier 3), sans passer par une requête ("where slug ==").
// Rattachement des données (secteurs/équipes/passages) : chantier 2.
// Cloisonnement inter-organisations : chantier 4.

async function creerOrganisation({ slug, nom, couleur, logoBase64 = null, actif = true }) {
  await setDoc(doc(db, COLLECTIONS.ORGANISATIONS, slug), {
    slug, nom, couleur, logoBase64, actif,
    dateCreation: serverTimestamp()
  });
}

const obtenirOrganisation = (slug) => fsGet(COLLECTIONS.ORGANISATIONS, slug);

// Lecture ouverte à toute session authentifiée (y compris anonyme) — voir
// les règles Firestore. Utilisée par l'écran de connexion équipier pour
// afficher la grille des casernes actives (chantier multi-tenant, point 3).
const listerOrganisations = () => fsGetAll(COLLECTIONS.ORGANISATIONS);

// Identification d'une caserne par code saisi à la connexion (chantier
// multi-tenant, point 3). Normalise la casse/espaces et exige une
// organisation active — un code désactivé se comporte comme inconnu.
async function identifierOrganisation(code) {
  const slug = String(code || "").trim().toLowerCase();
  if (!slug) return null;
  const org = await obtenirOrganisation(slug);
  return (org && org.actif) ? org : null;
}

const _networkListeners = [];
let _isOnline = navigator.onLine;
window.addEventListener("online",  () => { _isOnline = true;  _networkListeners.forEach(cb => cb(true)); });
window.addEventListener("offline", () => { _isOnline = false; _networkListeners.forEach(cb => cb(false)); });
function isOnline() { return _isOnline; }
function onNetworkChange(cb) {
  _networkListeners.push(cb);
  return () => { const idx = _networkListeners.indexOf(cb); if (idx > -1) _networkListeners.splice(idx, 1); };
}

export {
  db, auth, writeBatch,
  COLLECTIONS, ORGANISATION_ACTUELLE,
  fsCollection, fsDoc, fsAdd, fsSet, fsUpdate, fsDelete, fsLot,
  fsGet, fsGetAll, fsQuery, fsGetRapide, fsQueryRapide, fsListen, fsListenDoc, fsGetAllOrg, fsListenOrg,
  nbEcrituresEnAttente, surEcrituresEnAttente, surEcritureLente, surEchecEcriture,
  definirOrganisationCourante, organisationCourante,
  loginGoogle, getLoginRedirect, logoutGoogle, onAuth, isAdmin, loginPin,
  obtenirOrganisationAdmin, estSuperAdminEmail,
  listerAdmins, ajouterAdmin, retirerAdmin, normaliserEmailAdmin, emailAdminValide,
  assurerSession, estAnonyme,
  creerOrganisation, obtenirOrganisation, listerOrganisations, identifierOrganisation,
  where, orderBy, serverTimestamp, increment,
  isOnline, onNetworkChange, enableNetwork, disableNetwork
};

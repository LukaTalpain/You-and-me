// Tout ce qui parle à Firebase est ici. Même projet Firebase que Nous Deux, mais des données séparées :
//   lucie/{uid}               : réglages (nom, couleur, rubriques…)
//   lucie/{uid}/elements/{id} : tout ce qui est rangé dans les rubriques
//   lucie/{uid}/images/{id}   : dessins en grand (l'élément du même id garde la miniature)
//   lucie_demandes/{id}       : demandes pour faire évoluer l'app (lisibles par Claude sans compte)
import { firebaseConfig } from "../firebase-config.js";

const V = "https://www.gstatic.com/firebasejs/13.5.0";
const [{ initializeApp }, A, F] = await Promise.all([
  import(`${V}/firebase-app.js`),
  import(`${V}/firebase-auth.js`),
  import(`${V}/firebase-firestore.js`),
]);

// Le nom "lucie" sépare la connexion et le cache de ceux de Nous Deux (les deux apps ont la même adresse de base).
const app = initializeApp(firebaseConfig, "lucie");
const auth = A.getAuth(app);
const db = F.initializeFirestore(app, {
  localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }),
});

export const surConnexion = (cb) => A.onAuthStateChanged(auth, cb);
export const connecter = (email, mdp) => A.signInWithEmailAndPassword(auth, email, mdp);
export const deconnecter = () => A.signOut(auth);
export const mdpOublie = (email) => { auth.languageCode = "fr"; return A.sendPasswordResetEmail(auth, email); };
export async function changerMdp(ancien, nouveau) {
  const u = auth.currentUser;
  await A.reauthenticateWithCredential(u, A.EmailAuthProvider.credential(u.email, ancien));
  await A.updatePassword(u, nouveau);
}

const liste = (s) => s.docs.map((d) => ({ ...d.data(), id: d.id }));
const reglages = (uid) => F.doc(db, "lucie", uid);
const elements = (uid) => F.collection(db, "lucie", uid, "elements");
const demandes = () => F.collection(db, "lucie_demandes");

// cb(données ou null, vientDuCache)
export const ecouterReglages = (uid, cb, erreur) =>
  F.onSnapshot(reglages(uid), { includeMetadataChanges: true }, (d) => cb(d.exists() ? d.data() : null, d.metadata.fromCache), erreur);
export const majReglages = (uid, champs) => F.setDoc(reglages(uid), champs, { merge: true });

export const ecouterElements = (uid, cb, erreur) => F.onSnapshot(elements(uid), (s) => cb(liste(s)), erreur);
export const ajouter = (uid, data) => F.addDoc(elements(uid), data);
export const modifier = (uid, id, champs) => F.updateDoc(F.doc(elements(uid), id), champs);
export const supprimer = (uid, id) => F.deleteDoc(F.doc(elements(uid), id));

export const ecouterDemandes = (cb, erreur) => F.onSnapshot(demandes(), (s) => cb(liste(s)), erreur);
export const envoyerDemande = (data) => F.addDoc(demandes(), data);
export const modifierDemande = (id, champs) => F.updateDoc(F.doc(demandes(), id), champs);
export const supprimerDemande = (id) => F.deleteDoc(F.doc(demandes(), id));

// Dessins : miniature dans l'élément, grande image à part et lue seulement quand on l'ouvre.
const image = (uid, id) => F.doc(db, "lucie", uid, "images", id);
export function ajouterDessin(uid, data, src) {
  const d = F.doc(elements(uid)), lot = F.writeBatch(db);
  lot.set(d, data); lot.set(image(uid, d.id), { src });
  return lot.commit();
}
export function supprimerDessin(uid, id) {
  const lot = F.writeBatch(db);
  lot.delete(F.doc(elements(uid), id)); lot.delete(image(uid, id));
  return lot.commit();
}
export const lireImage = async (uid, id) => (await F.getDoc(image(uid, id))).data()?.src;

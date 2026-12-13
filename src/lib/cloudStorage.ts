import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import type { SavedProject } from "./storage";

export async function syncUserProfile(uid: string, name: string, email: string) {
  try {
    await setDoc(
      doc(db, "users", uid),
      {
        uid,
        name,
        email,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Offline or Firestore rules not yet deployed — fail silently, local auth still works
  }
}

export async function listCloudProjects(uid: string): Promise<SavedProject[]> {
  try {
    const q = query(
      collection(db, "users", uid, "projects"),
      orderBy("updatedAt", "desc")
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SavedProject);
  } catch {
    return [];
  }
}

export async function saveCloudProject(uid: string, project: SavedProject) {
  try {
    await setDoc(
      doc(db, "users", uid, "projects", project.id),
      {
        id: project.id,
        title: project.title,
        toolId: project.toolId,
        category: project.category,
        updatedAt: project.updatedAt,
        preview: project.preview || "",
        data: project.data ?? null,
      },
      { merge: true }
    );
  } catch {
    // Offline fallback: already persisted in IndexedDB
  }
}

export async function deleteCloudProject(uid: string, projectId: string) {
  try {
    await deleteDoc(doc(db, "users", uid, "projects", projectId));
  } catch {
    // Offline fallback
  }
}

export async function listCommunityPosts<T>(): Promise<T[]> {
  try {
    const q = query(
      collection(db, "community_posts"),
      orderBy("createdTs", "desc")
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as T);
  } catch {
    return [];
  }
}

export async function saveCommunityPost<T extends { id: string }>(post: T) {
  try {
    await setDoc(
      doc(db, "community_posts", post.id),
      {
        ...post,
        createdTs: (post as { createdTs?: number }).createdTs || Date.now(),
      },
      { merge: true }
    );
  } catch {
    // Offline or rules fallback: persisted locally in IndexedDB
  }
}

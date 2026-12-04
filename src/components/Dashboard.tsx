import { useCallback, useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";

const API_BASE_URL = "http://127.0.0.1:8000/api/v1";

type Post = {
  id: number;
  title: string;
  slug: string;
  content: string;
  author: string;
  is_published: boolean;
  created_at: string;
};

type Section = {
  id: number;
  key_name: string;
  title: string;
  subtitle: string | null;
  content: string | null;
  order: number;
  is_active: boolean;
};

type PostInput = Omit<Post, "id" | "created_at">;
type SectionInput = Pick<Section, "title" | "content">;
type ActiveTab = "posts" | "sections";
type ModalState =
  | { kind: "post"; post: Post | null }
  | { kind: "section"; section: Section }
  | null;

const fallbackPosts: Post[] = [
  {
    id: -1,
    title: "Bienvenido a Simple CMS",
    slug: "bienvenido-a-simple-cms",
    content: "Esta es una publicación de ejemplo.",
    author: "Equipo editorial",
    is_published: true,
    created_at: "2026-01-15T10:00:00Z",
  },
  {
    id: -2,
    title: "Novedades de la semana",
    slug: "novedades-de-la-semana",
    content: "Un borrador de ejemplo para mostrar el panel.",
    author: "Ana García",
    is_published: false,
    created_at: "2026-01-12T14:30:00Z",
  },
];

const fallbackSections: Section[] = [
  {
    id: -1,
    key_name: "hero",
    title: "Tu próxima gran idea empieza aquí",
    subtitle: "Hero",
    content: "Presenta tu proyecto con un mensaje claro y atractivo.",
    order: 1,
    is_active: true,
  },
  {
    id: -2,
    key_name: "about",
    title: "Sobre Nosotros",
    subtitle: "Quiénes somos",
    content: "Cuenta la historia y los valores de tu equipo.",
    order: 2,
    is_active: true,
  },
  {
    id: -3,
    key_name: "contact",
    title: "Contacto",
    subtitle: "Hablemos",
    content: "Invita a tus visitantes a ponerse en contacto contigo.",
    order: 3,
    is_active: true,
  },
];

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Error HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("es", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: "posts" | "sections" | "plus" | "close" | "edit" | "trash" | "layers";
  className?: string;
}) {
  const paths: Record<typeof name, ReactNode> = {
    posts: (
      <>
        <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H20" />
        <path d="M6 4v16a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
        <path d="M8 8h9M8 12h9M8 16h6" />
      </>
    ),
    sections: (
      <>
        <rect x="3" y="3" width="8" height="8" rx="1.5" />
        <rect x="13" y="3" width="8" height="5" rx="1.5" />
        <rect x="13" y="10" width="8" height="11" rx="1.5" />
        <rect x="3" y="13" width="8" height="8" rx="1.5" />
      </>
    ),
    plus: <path d="M12 5v14m-7-7h14" />,
    close: <path d="m18 6-12 12M6 6l12 12" />,
    edit: (
      <>
        <path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" />
      </>
    ),
    layers: (
      <>
        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
        <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
    >
      {paths[name]}
    </svg>
  );
}

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("posts");
  const [posts, setPosts] = useState<Post[]>(fallbackPosts);
  const [sections, setSections] = useState<Section[]>(fallbackSections);
  const [isApiConnected, setIsApiConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [modal, setModal] = useState<ModalState>(null);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const loadContent = useCallback(async () => {
    const [postsResult, sectionsResult] = await Promise.allSettled([
      requestJson<Post[]>("/posts"),
      requestJson<Section[]>("/sections"),
    ]);

    if (postsResult.status === "fulfilled") {
      setPosts(postsResult.value);
    } else {
      setPosts(fallbackPosts);
    }

    if (sectionsResult.status === "fulfilled") {
      setSections(sectionsResult.value);
    } else {
      setSections(fallbackSections);
    }

    const connected =
      postsResult.status === "fulfilled" && sectionsResult.status === "fulfilled";
    setIsApiConnected(connected);
    if (!connected) {
      setError("No se pudo conectar con la API. Se muestran datos de ejemplo.");
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    // The state updates happen after the asynchronous API requests resolve.
    // eslint-disable-next-line react/set-state-in-effect
    void loadContent();
  }, [loadContent]);

  async function savePost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (modal?.kind !== "post") return;
    setIsSaving(true);
    setError("");

    const formData = new FormData(event.currentTarget);
    const payload: PostInput = {
      title: String(formData.get("title") ?? "").trim(),
      slug: String(formData.get("slug") ?? "").trim(),
      content: String(formData.get("content") ?? "").trim(),
      author: String(formData.get("author") ?? "").trim(),
      is_published: formData.get("is_published") === "on",
    };

    try {
      if (!isApiConnected) {
        if (modal.post) {
          setPosts((current) =>
            current.map((post) =>
              post.id === modal.post?.id ? { ...post, ...payload } : post,
            ),
          );
        } else {
          setPosts((current) => [
            { ...payload, id: -Date.now(), created_at: new Date().toISOString() },
            ...current,
          ]);
        }
        setModal(null);
        return;
      }

      if (modal.post) {
        await requestJson<Post>(`/posts/${modal.post.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await requestJson<Post>("/posts", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setModal(null);
      await loadContent();
    } catch (saveError) {
      setError(
        `No se pudo guardar la publicación: ${
          saveError instanceof Error ? saveError.message : "error desconocido"
        }`,
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function deletePost(post: Post) {
    if (!window.confirm(`¿Eliminar la publicación “${post.title}”?`)) return;
    setError("");
    if (!isApiConnected) {
      setPosts((current) => current.filter((item) => item.id !== post.id));
      return;
    }

    try {
      await requestJson<void>(`/posts/${post.id}`, { method: "DELETE" });
      await loadContent();
    } catch (deleteError) {
      setError(
        `No se pudo eliminar la publicación: ${
          deleteError instanceof Error ? deleteError.message : "error desconocido"
        }`,
      );
    }
  }

  async function saveSection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (modal?.kind !== "section") return;
    setIsSaving(true);
    setError("");

    const formData = new FormData(event.currentTarget);
    const payload: SectionInput = {
      title: String(formData.get("title") ?? "").trim(),
      content: String(formData.get("content") ?? "").trim(),
    };

    try {
      if (!isApiConnected) {
        setSections((current) =>
          current.map((section) =>
            section.id === modal.section.id ? { ...section, ...payload } : section,
          ),
        );
        setModal(null);
        return;
      }

      await requestJson<Section>(`/sections/${modal.section.id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setModal(null);
      await loadContent();
    } catch (saveError) {
      setError(
        `No se pudo guardar la sección: ${
          saveError instanceof Error ? saveError.message : "error desconocido"
        }`,
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/90 shadow-lg shadow-black/10 backdrop-blur-xl">
        <div className="mx-auto flex min-h-[76px] max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-fit items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-400/20 bg-indigo-500/10 text-indigo-300 shadow-inner shadow-indigo-400/10">
              <Icon name="layers" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-semibold tracking-tight text-white">SimpleCMS</span>
              <span className="text-[11px] font-medium text-slate-500">v1.0</span>
            </div>
          </div>

          <nav
            aria-label="Navegación principal"
            className="order-3 flex w-full items-center justify-center gap-1 sm:order-none sm:w-auto"
          >
            <button
              className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition sm:px-4 ${
                activeTab === "posts"
                  ? "bg-indigo-500/15 text-indigo-200 ring-1 ring-inset ring-indigo-400/20"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-100"
              }`}
              onClick={() => setActiveTab("posts")}
              type="button"
            >
              <Icon name="posts" className="h-4 w-4" />
              Publicaciones
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] ${
                  activeTab === "posts"
                    ? "bg-indigo-400/15 text-indigo-200"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                {posts.length}
              </span>
            </button>
            <button
              className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition sm:px-4 ${
                activeTab === "sections"
                  ? "bg-indigo-500/15 text-indigo-200 ring-1 ring-inset ring-indigo-400/20"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-100"
              }`}
              onClick={() => setActiveTab("sections")}
              type="button"
            >
              <Icon name="sections" className="h-4 w-4" />
              Secciones Landing
            </button>
          </nav>

          <div
            className={`flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium ${
              isApiConnected
                ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                : "border-amber-500/20 bg-amber-500/10 text-amber-300"
            }`}
            title={API_BASE_URL.replace("/api/v1", "")}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${
                isApiConnected ? "bg-emerald-400" : "bg-amber-400"
              }`}
            />
            <span>{isApiConnected ? "API Online" : "API Offline"}</span>
            <span className="hidden border-l border-current/20 pl-2 text-[10px] opacity-70 lg:inline">
              {API_BASE_URL.replace("/api/v1", "")}
            </span>
          </div>
        </div>
      </header>

      <main className="min-h-[calc(100vh-76px)]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {error && (
            <div
              className="mb-6 flex items-start justify-between gap-4 rounded-lg border border-amber-900/70 bg-amber-950/30 px-4 py-3 text-sm text-amber-200"
              role="status"
            >
              <p>{error}</p>
              <button
                aria-label="Cerrar aviso"
                className="shrink-0 text-amber-300 hover:text-white"
                onClick={() => setError("")}
                type="button"
              >
                <Icon name="close" className="h-4 w-4" />
              </button>
            </div>
          )}

          {activeTab === "posts" ? (
            <>
              <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-sm text-slate-400">
                    Administra y publica los artículos de tu blog.
                  </p>
                  <p className="mt-2 text-xs text-slate-600">
                    {posts.length} {posts.length === 1 ? "publicación" : "publicaciones"}
                  </p>
                </div>
                <button
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-indigo-950/40 transition hover:from-indigo-500 hover:to-violet-500 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 focus:ring-offset-slate-950"
                  onClick={() => setModal({ kind: "post", post: null })}
                  type="button"
                >
                  <Icon name="plus" className="h-4 w-4" />
                  Nueva Publicación
                </button>
              </div>

              <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90 shadow-xl shadow-black/10">
                <div className="border-b border-slate-800 px-5 py-4">
                  <h2 className="text-sm font-semibold">Todas las publicaciones</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Consulta y administra el contenido del blog.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="bg-slate-900/70 text-xs text-slate-500">
                      <tr>
                        <th className="px-5 py-3 font-medium">Título</th>
                        <th className="px-5 py-3 font-medium">Autor</th>
                        <th className="px-5 py-3 font-medium">Estado</th>
                        <th className="px-5 py-3 font-medium">Fecha</th>
                        <th className="px-5 py-3 text-right font-medium">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {isLoading ? (
                        <tr>
                          <td className="px-5 py-12 text-center text-sm text-slate-500" colSpan={5}>
                            Cargando publicaciones…
                          </td>
                        </tr>
                      ) : posts.length === 0 ? (
                        <tr>
                          <td className="px-5 py-12 text-center text-sm text-slate-500" colSpan={5}>
                            Todavía no hay publicaciones.
                          </td>
                        </tr>
                      ) : (
                        posts.map((post) => (
                          <tr className="transition hover:bg-slate-800/40" key={post.id}>
                            <td className="max-w-sm px-5 py-4">
                              <p className="truncate font-medium text-slate-200">{post.title}</p>
                              <p className="mt-1 truncate text-xs text-slate-500">/{post.slug}</p>
                            </td>
                            <td className="px-5 py-4 text-slate-400">{post.author}</td>
                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                                  post.is_published
                                    ? "bg-emerald-400/10 text-emerald-300"
                                    : "bg-slate-700/70 text-slate-300"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    post.is_published ? "bg-emerald-400" : "bg-slate-400"
                                  }`}
                                />
                                {post.is_published ? "Publicado" : "Borrador"}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                              {formatDate(post.created_at)}
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex justify-end gap-1">
                                <button
                                  aria-label={`Editar ${post.title}`}
                                  className="rounded-md p-2 text-slate-400 transition hover:bg-slate-700 hover:text-white"
                                  onClick={() => setModal({ kind: "post", post })}
                                  type="button"
                                >
                                  <Icon name="edit" className="h-4 w-4" />
                                </button>
                                <button
                                  aria-label={`Eliminar ${post.title}`}
                                  className="rounded-md p-2 text-slate-500 transition hover:bg-red-950/50 hover:text-red-300"
                                  onClick={() => void deletePost(post)}
                                  type="button"
                                >
                                  <Icon name="trash" className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          ) : (
            <>
              <div className="mb-7">
                <p className="text-sm text-slate-400">
                  Actualiza el contenido principal de tu landing page.
                </p>
                <p className="mt-2 text-xs text-slate-600">
                  {sections.length} {sections.length === 1 ? "sección" : "secciones"}
                </p>
              </div>

              {isLoading ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/90 px-5 py-12 text-center text-sm text-slate-500">
                  Cargando secciones…
                </div>
              ) : sections.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/90 px-5 py-12 text-center text-sm text-slate-500">
                  Todavía no hay secciones.
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {[...sections]
                    .sort((a, b) => a.order - b.order)
                    .map((section) => (
                      <article
                        className="group flex min-h-64 flex-col rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl shadow-black/10 transition duration-200 hover:-translate-y-0.5 hover:border-indigo-500/30 hover:shadow-indigo-950/20"
                        key={section.id}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300">
                            <Icon name="sections" className="h-[18px] w-[18px]" />
                          </div>
                          <span className="rounded-md border border-slate-700/80 px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                            {section.key_name}
                          </span>
                        </div>
                        <div className="mt-5 flex-1">
                          <div className="flex items-center gap-2">
                            <h2 className="font-semibold text-slate-100">{section.title}</h2>
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                section.is_active ? "bg-emerald-400" : "bg-slate-600"
                              }`}
                              title={section.is_active ? "Activa" : "Inactiva"}
                            />
                          </div>
                          {section.subtitle && (
                            <p className="mt-1 text-xs text-slate-500">{section.subtitle}</p>
                          )}
                          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-400">
                            {section.content || "Sin contenido todavía."}
                          </p>
                        </div>
                        <button
                          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-indigo-500/40 hover:bg-indigo-500/10 hover:text-indigo-200"
                          onClick={() => setModal({ kind: "section", section })}
                          type="button"
                        >
                          <Icon name="edit" className="h-4 w-4" />
                          Editar Sección
                        </button>
                      </article>
                    ))}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {modal && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) setModal(null);
          }}
        >
          <section
            aria-labelledby="modal-title"
            aria-modal="true"
            className="my-auto w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900/95 shadow-2xl shadow-black/50"
            role="dialog"
          >
            <div className="flex items-start justify-between border-b border-slate-800 px-6 py-5">
              <div>
                <h2 className="font-semibold text-slate-100" id="modal-title">
                  {modal.kind === "post"
                    ? modal.post
                      ? "Editar publicación"
                      : "Nueva publicación"
                    : "Editar sección"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {modal.kind === "post"
                    ? "Completa los datos de la publicación."
                    : `Actualiza el contenido de ${modal.section.key_name}.`}
                </p>
              </div>
              <button
                aria-label="Cerrar modal"
                className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-white"
                disabled={isSaving}
                onClick={() => setModal(null)}
                type="button"
              >
                <Icon name="close" className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <p
                className="mx-6 mt-5 rounded-lg border border-red-900/70 bg-red-950/30 px-3 py-2 text-sm text-red-200"
                role="alert"
              >
                {error}
              </p>
            )}

            {modal.kind === "post" ? (
              <form className="space-y-4 px-6 py-5" onSubmit={(event) => void savePost(event)}>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Título</span>
                  <input
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20"
                    defaultValue={modal.post?.title ?? ""}
                    name="title"
                    placeholder="Título de la publicación"
                    required
                  />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-slate-300">Slug</span>
                    <input
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20"
                      defaultValue={modal.post?.slug ?? ""}
                      name="slug"
                      placeholder="mi-publicacion"
                      required
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-slate-300">Autor</span>
                    <input
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20"
                      defaultValue={modal.post?.author ?? ""}
                      name="author"
                      placeholder="Nombre del autor"
                      required
                    />
                  </label>
                </div>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Contenido</span>
                  <textarea
                    className="min-h-36 w-full resize-y rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm leading-relaxed text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20"
                    defaultValue={modal.post?.content ?? ""}
                    name="content"
                    placeholder="Escribe el contenido de la publicación…"
                    required
                  />
                </label>
                <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-3">
                  <input
                    className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-indigo-500 focus:ring-indigo-500 focus:ring-offset-slate-950"
                    defaultChecked={modal.post?.is_published ?? false}
                    name="is_published"
                    type="checkbox"
                  />
                  <span>
                    <span className="block text-sm font-medium text-slate-200">
                      Publicar ahora
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      Si no se marca, se guardará como borrador.
                    </span>
                  </span>
                </label>
                <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
                  <button
                    className="rounded-lg px-4 py-2 text-sm font-medium text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
                    disabled={isSaving}
                    onClick={() => setModal(null)}
                    type="button"
                  >
                    Cancelar
                  </button>
                  <button
                    className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isSaving}
                    type="submit"
                  >
                    {isSaving ? "Guardando…" : "Guardar publicación"}
                  </button>
                </div>
              </form>
            ) : (
              <form className="space-y-4 px-6 py-5" onSubmit={(event) => void saveSection(event)}>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Título</span>
                  <input
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20"
                    defaultValue={modal.section.title}
                    name="title"
                    placeholder="Título de la sección"
                    required
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Contenido</span>
                  <textarea
                    className="min-h-40 w-full resize-y rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm leading-relaxed text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20"
                    defaultValue={modal.section.content ?? ""}
                    name="content"
                    placeholder="Contenido de la sección…"
                  />
                </label>
                <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
                  <button
                    className="rounded-lg px-4 py-2 text-sm font-medium text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
                    disabled={isSaving}
                    onClick={() => setModal(null)}
                    type="button"
                  >
                    Cancelar
                  </button>
                  <button
                    className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isSaving}
                    type="submit"
                  >
                    {isSaving ? "Guardando…" : "Guardar cambios"}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

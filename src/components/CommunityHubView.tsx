"use client";

import React, { useEffect, useState } from "react";
import {
  MessageSquare,
  FileText,
  Calendar,
  Lightbulb,
  BookOpen,
  Users,
  ThumbsUp,
  Eye,
  Plus,
  X,
  Send,
  ChevronDown,
  Info,
} from "lucide-react";
import { getKV, setKV } from "../lib/storage";
import { listCommunityPosts, saveCommunityPost } from "../lib/cloudStorage";
import { cn } from "../lib/utils";

type PostCategory = "Discussions" | "Blogs" | "Events" | "Ideas" | "KBs" | "Groups";

interface CommunityReply {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

interface CommunityPost {
  id: string;
  title: string;
  body: string;
  author: string;
  role: string;
  category: PostCategory;
  tags: string[];
  createdAt: string;
  views: number;
  likes: number;
  liked?: boolean;
  replies: CommunityReply[];
}

interface CommunityHubViewProps {
  currentUserName?: string;
  isSignedIn: boolean;
  onRequireAuth: () => void;
}

const STARTER_POSTS: CommunityPost[] = [
  {
    id: "post-1",
    title: "How I organize my KNUST CWA & semester courses in Spreadsheet Studio",
    body: "I built a simple semester tracker using SUM and AVERAGE formulas in Spreadsheet Studio. Sharing my setup so anyone tracking 18+ credit hours can keep their CWA on target without installing Excel.",
    author: "Kwame_Mensah",
    role: "KNUST Computer Science",
    category: "Ideas",
    tags: ["SPREADSHEET", "CWA", "STUDY TIPS"],
    createdAt: "Dec 6, 2026",
    views: 42,
    likes: 12,
    replies: [
      {
        id: "r-1",
        author: "Abena_Osei",
        text: "This is super helpful! Did you use weighted credit hours in your formula?",
        createdAt: "2h ago",
      },
    ],
  },
  {
    id: "post-2",
    title: "Best Graphix Studio poster dimensions for SRC & campus events",
    body: "Quick tip for everyone designing flyers for hall week or department seminars: use the 1080x1350 portrait preset for WhatsApp statuses and A4 for notice boards. Export as PNG for crisp QR codes.",
    author: "Efua_Boateng",
    role: "UG Design Club",
    category: "Blogs",
    tags: ["GRAPHIX", "POSTERS", "CAMPUS"],
    createdAt: "Dec 5, 2026",
    views: 28,
    likes: 9,
    replies: [],
  },
  {
    id: "post-3",
    title: "Looking for study group partners for Calculus II & Linear Algebra",
    body: "Anyone on campus or online want to share flashcards and solve past questions together this week? We can use the Flashcards & Quiz Engine to test each other.",
    author: "Kofi_Adjei",
    role: "UCC Engineering",
    category: "Groups",
    tags: ["MATH", "STUDY GROUP", "FLASHCARDS"],
    createdAt: "Dec 4, 2026",
    views: 19,
    likes: 5,
    replies: [],
  },
  {
    id: "post-4",
    title: "Guide: Merging & compressing assignment PDFs under 2MB for portal upload",
    body: "If your LMS rejects large scanned lab reports, open Everything PDF Editor -> Merge PDFs, then run Optimize PDF. Keeps text sharp while cutting file size by 70%.",
    author: "Yaw_Asante",
    role: "Top Contributor",
    category: "KBs",
    tags: ["PDF", "TUTORIAL"],
    createdAt: "Dec 3, 2026",
    views: 64,
    likes: 18,
    replies: [],
  },
];

export interface CommunityEvent {
  id: string;
  title: string;
  desc: string;
  date: string;
  format: string;
  gradient: string;
  pinned?: boolean;
}

export const DEFAULT_UPCOMING_EVENTS: CommunityEvent[] = [
  {
    id: "ev-1",
    title: "Hello Ghana Student Builders & AI Workshop",
    desc: "Practical peer exchange on using offline-first document, PDF, and design tools for faster academic research.",
    date: "Friday, Dec 11, 2026 at 4:00 PM GMT",
    format: "Online & Campus",
    gradient: "from-amber-400 via-yellow-300 to-orange-300",
  },
  {
    id: "ev-2",
    title: "Academic Writing & APA Citation Clinic",
    desc: "Live walkthrough on checking originality, structuring lab reports, and formatting citations cleanly.",
    date: "Monday, Dec 14, 2026 at 6:00 PM GMT",
    format: "Virtual",
    gradient: "from-emerald-400 via-teal-300 to-cyan-300",
  },
];

const CATEGORIES: { id: "All" | PostCategory; label: string; icon?: React.ReactNode }[] = [
  { id: "All", label: "All" },
  { id: "Discussions", label: "Discussions", icon: <MessageSquare className="w-3.5 h-3.5" /> },
  { id: "Blogs", label: "Blogs", icon: <FileText className="w-3.5 h-3.5" /> },
  { id: "Events", label: "Events", icon: <Calendar className="w-3.5 h-3.5" /> },
  { id: "Ideas", label: "Ideas", icon: <Lightbulb className="w-3.5 h-3.5" /> },
  { id: "KBs", label: "KBs", icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: "Groups", label: "Groups", icon: <Users className="w-3.5 h-3.5" /> },
];

export default function CommunityHubView({
  currentUserName,
  isSignedIn,
  onRequireAuth,
}: CommunityHubViewProps) {
  const [posts, setPosts] = useState<CommunityPost[]>(STARTER_POSTS);
  const [events, setEvents] = useState<CommunityEvent[]>(DEFAULT_UPCOMING_EVENTS);
  const [activeCategory, setActiveCategory] = useState<"All" | PostCategory>("All");
  const [sortBy, setSortBy] = useState<"latest" | "likes" | "replies">("latest");
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [eventsModalOpen, setEventsModalOpen] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<PostCategory>("Discussions");
  const [newTags, setNewTags] = useState("");
  const [newBody, setNewBody] = useState("");
  const [guestName, setGuestName] = useState("");

  useEffect(() => {
    Promise.all([
      getKV<CommunityPost[]>("hg_community_posts", STARTER_POSTS),
      listCommunityPosts<CommunityPost>(),
    ]).then(([localSaved, cloudSaved]) => {
      const mergedMap = new Map<string, CommunityPost>();
      const localList = Array.isArray(localSaved) && localSaved.length > 0 ? localSaved : STARTER_POSTS;
      localList.forEach((p) => mergedMap.set(p.id, p));
      if (Array.isArray(cloudSaved)) {
        cloudSaved.forEach((p) => {
          if (p && p.id) mergedMap.set(p.id, p);
        });
      }
      setPosts(Array.from(mergedMap.values()));
    });
    getKV<CommunityEvent[]>("hg_community_events", DEFAULT_UPCOMING_EVENTS).then((savedEv: CommunityEvent[]) => {
      if (Array.isArray(savedEv)) setEvents(savedEv);
    });
  }, []);

  const persistPosts = (next: CommunityPost[], changedPost?: CommunityPost) => {
    setPosts(next);
    setKV("hg_community_posts", next);
    if (changedPost) {
      saveCommunityPost(changedPost);
    }
  };

  const handleToggleLike = (id: string) => {
    let updatedPost: CommunityPost | undefined;
    const next = posts.map((p) => {
      if (p.id !== id) return p;
      updatedPost = {
        ...p,
        liked: !p.liked,
        likes: p.liked ? Math.max(0, p.likes - 1) : p.likes + 1,
      };
      return updatedPost;
    });
    persistPosts(next, updatedPost);
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    const resolvedAuthor =
      currentUserName?.trim() || guestName.trim() || "Guest";
    const created: CommunityPost = {
      id: `post-${Date.now()}`,
      title: newTitle.trim(),
      body: newBody.trim(),
      author: resolvedAuthor,
      role: isSignedIn ? "Community Member" : "Guest",
      category: newCategory,
      tags: newTags
        .split(",")
        .map((t) => t.trim().toUpperCase())
        .filter(Boolean),
      createdAt: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      views: 1,
      likes: 0,
      replies: [],
    };
    persistPosts([created, ...posts], created);
    setNewTitle("");
    setNewTags("");
    setNewBody("");
    setComposerOpen(false);
  };

  const handleAddReply = (postId: string) => {
    if (!replyText.trim()) return;
    const resolvedAuthor =
      currentUserName?.trim() || guestName.trim() || "Guest";
    let updatedPost: CommunityPost | undefined;
    const next = posts.map((p) => {
      if (p.id !== postId) return p;
      updatedPost = {
        ...p,
        replies: [
          ...p.replies,
          {
            id: `r-${Date.now()}`,
            author: resolvedAuthor,
            text: replyText.trim(),
            createdAt: "Just now",
          },
        ],
      };
      return updatedPost;
    });
    persistPosts(next, updatedPost);
    setReplyText("");
  };

  const filteredPosts = posts
    .filter((p) => activeCategory === "All" || p.category === activeCategory)
    .sort((a, b) => {
      if (sortBy === "likes") return b.likes - a.likes;
      if (sortBy === "replies") return b.replies.length - a.replies.length;
      return 0;
    });

  const selectedPost = posts.find((p) => p.id === selectedPostId) || null;

  return (
    <div className="h-full w-full overflow-y-auto bg-transparent text-gray-900 dark:text-gray-100">
      <div className="w-full px-4 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Main Feed */}
        <div className="order-2 lg:order-1 lg:col-span-8 space-y-5">
          {/* Latest Tab Header */}
          <div className="border-b border-gray-200 dark:border-white/10">
            <span className="inline-block pb-2.5 text-sm font-semibold border-b-2 border-amber-400 text-gray-900 dark:text-white">
              Latest
            </span>
          </div>

          {/* Filter Pills + Sort */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors border",
                      active
                        ? "bg-[#fde293] dark:bg-amber-400/90 text-gray-900 border-amber-300 font-semibold"
                        : "bg-white dark:bg-[#1e1f20] text-gray-700 dark:text-gray-300 border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5"
                    )}
                  >
                    {cat.icon}
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "latest" | "likes" | "replies")}
                className="appearance-none pl-3 pr-8 py-1.5 rounded-full text-xs font-medium bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-200 outline-none cursor-pointer"
              >
                <option value="latest">Sort by: Latest</option>
                <option value="likes">Sort by: Most Liked</option>
                <option value="replies">Sort by: Most Discussed</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div className="text-xs text-gray-500 dark:text-gray-400">
            Showing: Latest · {activeCategory}
          </div>

          {/* Posts List */}
          <div className="divide-y divide-gray-200/80 dark:divide-white/10">
            {filteredPosts.map((post) => (
              <article key={post.id} className="py-5 first:pt-2 space-y-2.5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-300 to-emerald-400 text-gray-900 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {post.author.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedPostId(post.id)}
                      className="text-left text-[15px] font-semibold text-gray-900 dark:text-white hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
                    >
                      {post.title}
                    </button>
                    <p className="text-[13px] text-gray-600 dark:text-gray-400 line-clamp-2 leading-relaxed">
                      {post.body}
                    </p>
                    <div className="text-xs text-gray-500 dark:text-gray-400 flex flex-wrap items-center gap-1.5">
                      <span className="underline decoration-gray-300">{post.author}</span>
                      <span>|</span>
                      <span>{post.role}</span>
                      <span>|</span>
                      <span>{post.createdAt}</span>
                      <span>|</span>
                      <span className="underline decoration-gray-300">{post.category}</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-1.5">
                        {post.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded bg-gray-100 dark:bg-white/10 text-[10px] font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wide"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5" /> {post.views}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleLike(post.id)}
                          className={cn(
                            "inline-flex items-center gap-1 hover:text-amber-600 transition-colors",
                            post.liked && "text-amber-600 dark:text-amber-400 font-semibold"
                          )}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" /> {post.likes}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedPostId(post.id)}
                          className="inline-flex items-center gap-1 hover:text-gray-800 dark:hover:text-gray-200"
                        >
                          <MessageSquare className="w-3.5 h-3.5" /> {post.replies.length}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Right Sidebar */}
        <aside className="order-1 lg:order-2 lg:col-span-4 space-y-6">
          {/* Community Hub Action Card */}
          <div className="rounded-xl border border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#1e1f20] p-5 shadow-xs space-y-3">
            <p className="text-[13px] text-gray-700 dark:text-gray-300 leading-relaxed">
              Share ideas, ask questions, or start a study discussion with the community — guests welcome.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900"
              >
                <Plus className="w-3.5 h-3.5" /> Start a conversation
              </button>
              {!isSignedIn && (
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-gray-200 dark:border-white/15 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/10"
                >
                  Sign in
                </button>
              )}
            </div>
          </div>

          {/* Upcoming Events (Desktop >= lg) */}
          <div className="hidden lg:block space-y-4">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
              Upcoming Events
            </h3>
            {[...events]
              .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned))
              .map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl border border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#1e1f20] overflow-hidden shadow-xs"
              >
                <div className={cn("h-28 w-full bg-gradient-to-r p-4 flex items-end justify-between", ev.gradient)}>
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-900/80 bg-white/75 px-2.5 py-0.5 rounded-full">
                    {ev.format}
                  </span>
                  {ev.pinned && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-950 bg-[#fde293] px-2 py-0.5 rounded-full">
                      Pinned
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-2">
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                    {ev.title}
                  </h4>
                  <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    {ev.desc}
                  </p>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 pt-1">
                    {ev.date}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Info Icon for Upcoming Events (< lg) */}
      <button
        type="button"
        onClick={() => setEventsModalOpen(true)}
        aria-label="Upcoming Events"
        title="Upcoming Events"
        className="lg:hidden fixed top-3 right-16 z-40 w-10 h-10 rounded-full bg-white/95 dark:bg-[#1e1f20]/95 border border-gray-200/70 dark:border-white/10 shadow-sm flex items-center justify-center text-gray-700 dark:text-gray-200"
      >
        <Info className="w-4 h-4" />
      </button>

      {/* Mobile Upcoming Events Modal */}
      {eventsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 lg:hidden">
          <div className="w-full max-w-md max-h-[80vh] flex flex-col rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/10 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-200/80 dark:border-white/10">
              <h3 className="text-base font-semibold">Upcoming Events</h3>
              <button
                type="button"
                onClick={() => setEventsModalOpen(false)}
                className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {[...events]
                .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned))
                .map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#252628] overflow-hidden shadow-xs"
                  >
                    <div className={cn("h-24 w-full bg-gradient-to-r p-3 flex items-end justify-between", ev.gradient)}>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-900/80 bg-white/75 px-2 py-0.5 rounded-full">
                        {ev.format}
                      </span>
                      {ev.pinned && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-950 bg-[#fde293] px-2 py-0.5 rounded-full">
                          Pinned
                        </span>
                      )}
                    </div>
                    <div className="p-3.5 space-y-1.5">
                      <h4 className="text-sm font-semibold">{ev.title}</h4>
                      <p className="text-xs text-gray-600 dark:text-gray-400">{ev.desc}</p>
                      <div className="text-[11px] text-gray-500">{ev.date}</div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* New Post Modal */}
      {composerOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreatePost}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/10 p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Start a conversation</h3>
              <button type="button" onClick={() => setComposerOpen(false)} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            {!isSignedIn && (
              <input
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Your name (optional, defaults to Guest)"
                className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs outline-none focus:border-amber-400"
              />
            )}
            <input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Post title..."
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-sm outline-none focus:border-amber-400"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as PostCategory)}
                className="px-3 py-2 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#252628] text-xs outline-none"
              >
                <option value="Discussions">Discussions</option>
                <option value="Ideas">Ideas</option>
                <option value="Blogs">Blogs</option>
                <option value="Events">Events</option>
                <option value="KBs">KBs</option>
                <option value="Groups">Groups</option>
              </select>
              <input
                value={newTags}
                onChange={(e) => setNewTags(e.target.value)}
                placeholder="Tags (comma separated)"
                className="px-3 py-2 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs outline-none focus:border-amber-400"
              />
            </div>
            <textarea
              required
              rows={4}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Share your idea, question, or guide..."
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-sm outline-none focus:border-amber-400 resize-none"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setComposerOpen(false)} className="px-4 py-2 rounded-full text-xs font-medium hover:bg-gray-100 dark:hover:bg-white/10">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900">
                Publish Post
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Thread Detail Modal */}
      {selectedPost && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-[#1e1f20] border border-gray-200 dark:border-white/10 shadow-xl overflow-hidden">
            <div className="flex items-start justify-between gap-3 p-5 border-b border-gray-200/80 dark:border-white/10">
              <div>
                <h3 className="text-base font-semibold">{selectedPost.title}</h3>
                <div className="text-xs text-gray-500 mt-1">
                  {selectedPost.author} · {selectedPost.role} · {selectedPost.createdAt}
                </div>
              </div>
              <button type="button" onClick={() => setSelectedPostId(null)} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                {selectedPost.body}
              </p>
              <div className="space-y-3 pt-3 border-t border-gray-100 dark:border-white/10">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Replies ({selectedPost.replies.length})
                </div>
                {selectedPost.replies.length === 0 ? (
                  <p className="text-xs text-gray-400">No replies yet. Be the first to comment!</p>
                ) : (
                  selectedPost.replies.map((r) => (
                    <div key={r.id} className="p-3 rounded-xl bg-gray-50 dark:bg-white/5 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">{r.author}</span>
                        <span className="text-gray-400">{r.createdAt}</span>
                      </div>
                      <p className="text-xs text-gray-700 dark:text-gray-300">{r.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddReply(selectedPost.id);
              }}
              className="p-4 border-t border-gray-200/80 dark:border-white/10 space-y-2"
            >
              {!isSignedIn && (
                <input
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Your name (optional, defaults to Guest)"
                  className="w-full px-3.5 py-1.5 rounded-full border border-gray-200 dark:border-white/10 bg-transparent text-xs outline-none focus:border-amber-400"
                />
              )}
              <div className="flex items-center gap-2">
                <input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a reply..."
                  className="flex-1 px-3.5 py-2 rounded-full border border-gray-200 dark:border-white/10 bg-transparent text-xs outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full text-xs font-semibold bg-[#fde293] hover:bg-[#fbd56a] text-gray-900"
                >
                  <Send className="w-3.5 h-3.5" /> Reply
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

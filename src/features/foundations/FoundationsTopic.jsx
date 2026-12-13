import TopicArticle from "@/features/learn/components/topic/TopicArticle";
import { LayerNav } from "@/features/learn/components/topic/TopicNav";
import { finishedLessons } from "@/features/learn/lib/lessonProgress";
import { TOPICS, TOPIC_GROUPS } from "./topics/topics.js";

// Progress is kept with the roadmap lessons, under this track id and the topic's group.
const TRACK_ID = "foundations";
const base = "/labs/foundations";
const num = (topic) => String(TOPICS.indexOf(topic) + 1).padStart(2, "0");
const link = (topic) => topic && { href: `${base}/${topic.slug}`, title: topic.title };

/** A Foundations topic written as a Learn topic, in the Learn reader with the Foundations list around it. */
export default function FoundationsTopic({ topic, content }) {
  const index = TOPICS.indexOf(topic);
  const group = TOPIC_GROUPS.find((g) => g.id === topic.group);
  const inGroup = TOPICS.filter((t) => t.group === topic.group);
  const lessons = inGroup.map((t) => ({ slug: t.slug, title: `${num(t)} ${t.title}`, step: group.title, locked: !t.lesson }));

  return (
    <TopicArticle
      // A fresh page per topic, so answers never leak into the next one.
      key={content.topicId}
      topic={content}
      progress={{ trackId: TRACK_ID, layerId: topic.group, slug: topic.slug }}
      back={{ to: base, title: "Foundations" }}
      renderNav={(done) => (
        <LayerNav
          lessons={lessons}
          currentSlug={topic.slug}
          doneSlugs={new Set([...finishedLessons(TRACK_ID, topic.group), ...(done ? [topic.slug] : [])])}
          base={base}
        />
      )}
      eyebrow={`${num(topic)} · ${group.label} · ${topic.difficulty}`}
      mentorPath={TRACK_ID}
      next={link(TOPICS.slice(index + 1).find((t) => t.lesson))}
      prev={link(TOPICS.slice(0, index).findLast((t) => t.lesson))}
      end={{ href: base, label: "Back to Foundations" }}
      labHref={topic.lab ? `${base}/lab/${topic.lab}` : null}
    />
  );
}

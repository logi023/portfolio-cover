import { projects } from "../../../lib/projects";
import ReturnLink from "./return-link";
import { notFound } from "next/navigation";
type Props = { params: Promise<{ id: string }> };
export function generateStaticParams() {
  return projects.map((p) => ({ id: String(p.id) }));
}
async function getProject({ params }: Props) {
  const { id } = await params;
  return projects.find((p) => String(p.id) === id) ?? notFound();
}
export async function generateMetadata(props: Props) {
  return { title: (await getProject(props)).name + " — Projects." };
}
export default async function ProjectDetail(props: Props) {
  const p = await getProject(props);
  return (
    <div id="wrap" className="project-detail">
      {/* header */}
      <header className="header-sub">
        <ReturnLink>PROJECTS</ReturnLink>
        <span className="section-title">{p.num} / 06</span>
      </header>
      <main>
        {/* 프로젝트 소개 */}
        <h1>{p.name}</h1>
        <p className="summary">{p.description}</p>
        {p.status && <p className="status">{p.status}</p>}
        <figure className="cover">
          <img
            src={(process.env.NEXT_PUBLIC_BASE_PATH || "") + "/" + p.cover}
            width={p.width}
            height={p.height}
            alt={p.alt}
          />
          {p.coverParts?.map((image) => (
            <img
              key={image.src}
              src={(process.env.NEXT_PUBLIC_BASE_PATH || "") + "/" + image.src}
              alt={image.alt}
              width={image.width}
              height={image.height}
              loading="lazy"
            />
          ))}
        </figure>
        <dl>
          {p.facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {/* 구현 과정 */}
        <section>
          <h2>구현 과정</h2>
          <div>
            {p.cases.map((item) => (
              <article key={item.title} className="case-copy">
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>
        {/* 프로젝트 상세 화면 */}
        {p.screens?.map((image) => (
          <figure className="study" key={image.src}>
            <img
              src={(process.env.NEXT_PUBLIC_BASE_PATH || "") + "/" + image.src}
              alt={image.alt}
              width={image.width}
              height={image.height}
              loading="lazy"
            />
          </figure>
        ))}
        {p.url && (
          <section>
            <h2>사이트</h2>
            <a href={p.url} target="_blank" rel="noopener noreferrer">
              사이트 방문하기
            </a>
          </section>
        )}
      </main>
      {/* footer */}
      <footer>
        <ReturnLink>목록으로 돌아가기</ReturnLink>
      </footer>
    </div>
  );
}

import type { CSSProperties } from "react";
import { projects, email } from "../lib/projects";
import Motion from "./motion";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const skills = [
  ["Design", "디자인 의도 이해"],
  ["Structure", "확장 가능한 구조"],
  ["Experience", "사용자 중심 구현"],
];
export default function Home() {
  return (
    <div id="wrap">
      {/* header */}
      <header className="header">
        <a className="header-title" href="#hero" aria-label="처음으로">
          iseul.
        </a>
        <button
          type="button"
          className="menu-btn"
          aria-label="메뉴"
          aria-expanded="false"
          aria-controls="mainNav"
        >
          <span></span>
          <span></span>
        </button>
        <nav id="mainNav" aria-label="주요 메뉴">
          <a href="#about">About</a>
          <a href="#projects">Projects</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>
      {/* intro */}
      <div
        className="hero"
        id="hero"
        tabIndex={-1}
        aria-label="이슬 포트폴리오"
      >
        <div className="fallback">
          <h1>WEB PUBLISHER</h1>
        </div>
        <canvas id="fluid" aria-hidden="true"></canvas>

        <div className="intro-info">
          <div className="name">
            이슬<span>ISEUL</span>
          </div>
          <div className="control">
            <span className="hint" id="hint">
              MOVE YOUR CURSOR
            </span>
          </div>
        </div>
      </div>
      <main id="content">
        {/* about */}
        <section id="about" tabIndex={-1} aria-labelledby="intro">
          <div className="about-title" inert>
            <p className="section-title">
              01 <span>/</span> ABOUT ME
            </p>
          </div>
          <div className="lead">
            <div className="inner">
              <h2 id="intro">
                <span>
                  <b>Design meets</b>
                </span>
                <span>
                  <b>Development.</b>
                </span>
              </h2>
              <div className="rule"></div>
            </div>
          </div>
          <div className="about-desc-wrap">
            <div className="about-desc">
              <h3>디자인을 이해하는 시선과 구현을 고민하는 사고.</h3>
              <p>
                디자인 실무 경험은 화면을 바라보는 기준이 되었고, 코드로
                구현하는 경험은 그 기준을 실현하는 방법이 되었습니다.
              </p>
              <p>
                시각적 완성도뿐 아니라 다양한 사용자 환경, 웹 접근성, 재사용
                가능한 컴포넌트 구조를 고려하며 지속적으로 발전할 수 있는
                서비스를 구현합니다.
              </p>
            </div>
          </div>
          <div className="skill-wrap">
            <div className="skills">
              <div id="skills2" role="group" aria-label="핵심 역량">
                <div className="orbit" aria-hidden="true">
                  <i></i>
                  <i></i>
                  <i></i>
                </div>
                {skills.map(([name, desc], i) => (
                  <div
                    key={name}
                    className="skill"
                    style={{ "--i": i } as CSSProperties}
                  >
                    <h3>{name}</h3>
                    <p>{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
        {/* projects */}
        <section id="projects" tabIndex={-1} aria-labelledby="ptitle">
          <div className="project-content">
            <div className="section-title-wrap">
              <div>
                <p className="section-title">
                  02 <span>/</span> PROJECTS
                </p>
                <h2 id="ptitle">Projects.</h2>
              </div>
              <div className="counter">
                <strong id="current">01</strong> <span>/</span> 06
              </div>
            </div>
            <div className="project-list">
              {projects.map((p) => (
                <a
                  key={p.id}
                  className="project-item"
                  href={basePath + "/projects/" + p.id + "/"}
                >
                  <figure>
                    <div className="cover">
                      <img
                        src={basePath + "/" + p.cover}
                        alt={p.alt}
                        width={p.width}
                        height={p.height}
                      />
                    </div>
                    <figcaption className="project-info">
                      <div>
                        <h3>{p.name}</h3>
                        <p>
                          {p.facts.find(([label]) => label === "기술 스택")?.[1]}
                        </p>
                      </div>
                      <span className="project-link">상세보기</span>
                    </figcaption>
                  </figure>
                </a>
              ))}
            </div>
            <div className="progress" aria-hidden="true">
              <div></div>
            </div>
          </div>
        </section>
        {/* contact */}
        <section id="contact" tabIndex={-1} aria-labelledby="connect">
          <p className="section-title">
            03 <span>/</span> CONTACT
          </p>
          <div className="greeting">
            <h2 id="connect">Let’s connect.</h2>
            <p>Thank you for your time.</p>
            <div className="contact-links">
              <a href={"mailto:" + email}>EMAIL</a>
            </div>
          </div>
          <footer>
            <span>© PORTFOLIO</span>
            <a href="#hero" id="back">
              BACK TO TOP
            </a>
          </footer>
        </section>
      </main>
      <Motion />
    </div>
  );
}

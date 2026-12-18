"use client";

import { useEffect, useState } from "react";

type Theme = "morning" | "night";

type CardItem = {
  icon: string;
  title: string;
  description: string;
  href: string;
  external: boolean;
  locked: boolean;
};

const ACTIVITY_FORM_URL =
  "https://form.jotform.com/262221782679061";

export default function AgentPortalPage() {
  const [theme, setTheme] = useState<Theme>("night");

  useEffect(() => {
    const saved = localStorage.getItem(
      "agent-dev-theme"
    ) as Theme | null;

    if (
      saved === "morning" ||
      saved === "night"
    ) {
      setTheme(saved);
    }
  }, []);

  function changeTheme(nextTheme: Theme) {
    setTheme(nextTheme);

    localStorage.setItem(
      "agent-dev-theme",
      nextTheme
    );

    document.documentElement.setAttribute(
      "data-rp-theme",
      nextTheme
    );
  }

  const isMorning = theme === "morning";

  const colors = {
    background: isMorning
      ? "#F5EFE4"
      : "#0D0B08",

    card: isMorning
      ? "#FFFDF8"
      : "#17130E",

    text: isMorning
      ? "#2C241A"
      : "#F4E8D0",

    muted: isMorning
      ? "#756A5A"
      : "#A89B86",

    gold: "#C9A24B",

    border: isMorning
      ? "#E3D3B2"
      : "#4A3B1E",

    softGold: isMorning
      ? "rgba(201,162,75,0.10)"
      : "rgba(201,162,75,0.07)",

    lockedBackground: isMorning
      ? "#F1EBDD"
      : "#14110D",

    lockedText: isMorning
      ? "#9B8F7C"
      : "#746B5E",
  };

  const cards: CardItem[] = [
    {
      icon: "🧮",
      title: "ข้อเสนอแบบประกัน",
      description:
        "คำนวณแบบประกันและจัดทำใบสรุปประกอบการเสนอขาย",
      href: "/agent/calculators",
      external: false,
      locked: false,
    },

    {
      icon: "📄",
      title: "แบบฟอร์มเอกสาร",
      description:
        "รวมแบบฟอร์ม PDF สำหรับใช้งานของตัวแทน",
      href: "/agent/forms",
      external: false,
      locked: false,
    },

    {
      icon: "📝",
      title: "แบบฟอร์ม 1,800 คะแนน",
      description:
        "บันทึกกิจกรรมตัวแทนประจำวัน",
      href: ACTIVITY_FORM_URL,
      external: true,
      locked: false,
    },

    {
      icon: "🔒",
      title: "ตั้งเป้าหมาย 2027",
      description:
        "ตั้งเป้าหมาย FYP / FYC / CASE ประจำปี",
      href: "/annual-target",
      external: false,
      locked: true,
    },
  ];
  return (
    <main
      style={{
        minHeight: "100vh",
        background: colors.background,
        color: colors.text,
        transition:
          "background .25s ease, color .25s ease",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 900,
          margin: "0 auto",
          padding: "34px 22px 70px",
        }}
      >
        {/* =========================
            HEADER
        ========================== */}

        <header
          style={{
            display: "flex",
            justifyContent:
              "space-between",
            alignItems: "flex-start",
            gap: 24,
            flexWrap: "wrap",
            marginBottom: 44,
          }}
        >
          <div>
            <div
              style={{
                color: colors.gold,
                fontSize: 12,
                fontWeight: 800,
                letterSpacing: 2.5,
                marginBottom: 10,
              }}
            >
              ROYAL PARTNER
            </div>

            <h1
              style={{
                margin: 0,
                fontSize:
                  "clamp(36px, 6vw, 56px)",
                lineHeight: 1.05,
                letterSpacing: "-1px",
              }}
            >
              เครื่องมือการทำงาน
            </h1>

            <p
              style={{
                marginTop: 12,
                marginBottom: 0,
                color: colors.muted,
                fontSize: 16,
                fontWeight: 400,
                lineHeight: 1.6,
              }}
            >
              สำหรับตัวแทน Royal Partner
            </p>

          </div>

          {/* =========================
              THEME SWITCH
          ========================== */}

          <div
            style={{
              display: "flex",
              gap: 4,
              padding: 5,
              borderRadius: 999,
              background: colors.card,
              border: `1px solid ${colors.border}`,
            }}
          >
            <button
              type="button"
              onClick={() =>
                changeTheme("morning")
              }
              style={{
                border: 0,
                borderRadius: 999,
                padding: "9px 14px",
                cursor: "pointer",
                fontWeight: 700,

                background: isMorning
                  ? colors.gold
                  : "transparent",

                color: isMorning
                  ? "#18120A"
                  : colors.muted,
              }}
            >
              ☀️ เช้า
            </button>

            <button
              type="button"
              onClick={() =>
                changeTheme("night")
              }
              style={{
                border: 0,
                borderRadius: 999,
                padding: "9px 14px",
                cursor: "pointer",
                fontWeight: 700,

                background: !isMorning
                  ? colors.gold
                  : "transparent",

                color: !isMorning
                  ? "#18120A"
                  : colors.muted,
              }}
            >
              🌙 กลางคืน
            </button>
          </div>
        </header>

        {/* =========================
            INTRO
        ========================== */}

        <section
          style={{
            padding: "22px 24px",
            borderRadius: 18,
            border: `1px solid ${colors.border}`,
            background: colors.softGold,
            marginBottom: 26,
          }}
        >

          <div
            style={{
              fontSize: 20,
              fontWeight: 800,
              marginBottom: 7,
            }}
          >
            บันทึกกิจกรรมผ่าน RP Grow Together
            และเลือกใช้ 3 เมนูด้านล่าง
          </div>

          <div
            style={{
              color: colors.muted,
              fontSize: 14,
              lineHeight: 1.6,
            }}
          >
            บันทึกกิจกรรมประจำวันผ่านปุ่มหลักเพียงจุดเดียว
            พร้อมเครื่องมือคำนวณแบบประกัน แบบฟอร์มเอกสาร
            และเมนูตั้งเป้าหมายประจำปี (ยังไม่เปิดใช้งาน)
          </div>
        </section>

        <section aria-labelledby="night-checkin-title" style={{
          background: colors.card, border: `1px solid ${colors.gold}`,
          borderRadius: 20, padding: "24px", marginBottom: 26,
        }}>
          <div style={{color: colors.gold, fontSize: 12, fontWeight: 800, letterSpacing: 2}}>
            RP GROW TOGETHER 2027
          </div>
          <h2 id="night-checkin-title" style={{fontSize: 26, margin: "12px 0 8px"}}>
            {isMorning ? "☀️ วางแผนวันนี้" : "🌙 Night Check-in"}
          </h2>
          <p style={{color: colors.muted, lineHeight: 1.7}}>
            {isMorning ? "เริ่มต้นวันใหม่ แล้วกลับมาบันทึกกิจกรรมเมื่อทำงานเสร็จ" : "ก่อนพักผ่อน มาทบทวนกิจกรรมที่ทำวันนี้ แล้วบันทึกผ่านแบบฟอร์มเดิม"}
          </p>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))",gap:10,margin:"18px 0"}}>
            {[["01","ทบทวนกิจกรรม"],["02","บันทึกผ่านฟอร์ม"],["03","กดส่งให้สำเร็จ"]].map(([n,label])=>(
              <div key={n} style={{background:colors.softGold,borderRadius:12,padding:12}}>
                <strong style={{color:colors.gold}}>{n}</strong>
                <div style={{fontSize:14,marginTop:5}}>{label}</div>
              </div>
            ))}
          </div>
          <p style={{fontSize:14,color:colors.muted,lineHeight:1.6}}>
            เริ่มสะสม RP Stars 1 มกราคม 2027 · +5 ดาวต่อวันที่มีบันทึก · โบนัส +10 ดาวทุก 5 วันต่อเนื่อง
          </p>
          <a href={ACTIVITY_FORM_URL} target="_blank" rel="noopener noreferrer"
            style={{display:"block",textAlign:"center",background:colors.gold,color:"#18120A",padding:"14px 16px",borderRadius:12,fontWeight:800,textDecoration:"none"}}>
            บันทึกกิจกรรมวันนี้ →
          </a>
          <p style={{fontSize:12,color:colors.muted,marginBottom:0,lineHeight:1.6}}>
            ใช้แบบฟอร์ม 1,800 คะแนนเดิม ไม่ต้องกรอกซ้ำ · ระบบนับจากรายการที่ส่งสำเร็จและเชื่อมกับตัวแทนได้ ไม่ใช่จากการกดเปิดฟอร์ม
          </p>
        </section>

        {/* =========================
            CARDS
        ========================== */}

        <div
          style={{
            display: "grid",

            gridTemplateColumns:
              "repeat(auto-fit, minmax(260px, 1fr))",

            gap: 18,
          }}
        >
          {cards.filter((card) => card.href !== ACTIVITY_FORM_URL).map((card) => {
            /*
             * =========================
             * LOCKED CARD
             * =========================
             *
             * ใช้ div แทน <a>
             * เพื่อไม่ให้มี navigation
             * ไปยัง /annual-target
             */

            if (card.locked) {
              return (
                <div
                  key={card.title}
                  aria-disabled="true"
                  style={{
                    color:
                      colors.lockedText,

                    background:
                      colors.lockedBackground,

                    border:
                      `1px solid ${colors.border}`,

                    borderRadius: 20,

                    padding: 24,

                    minHeight: 220,

                    display: "flex",

                    flexDirection:
                      "column",

                    boxShadow: isMorning
                      ? "0 12px 30px rgba(74,55,30,.04)"
                      : "0 14px 30px rgba(0,0,0,.08)",

                    cursor:
                      "not-allowed",

                    opacity: 0.72,

                    position:
                      "relative",
                  }}
                >
                  {/* STATUS BADGE */}

                  <div
                    style={{
                      position:
                        "absolute",

                      top: 18,
                      right: 18,

                      padding:
                        "6px 10px",

                      borderRadius:
                        999,

                      background:
                        colors.softGold,

                      color:
                        colors.gold,

                      fontSize: 11,

                      fontWeight:
                        800,
                    }}
                  >
                    🔒 LOCKED
                  </div>

                  {/* ICON */}

                  <div
                    style={{
                      width: 56,
                      height: 56,

                      borderRadius: 16,

                      background:
                        colors.softGold,

                      display: "flex",

                      alignItems:
                        "center",

                      justifyContent:
                        "center",

                      fontSize: 28,

                      marginBottom: 22,
                    }}
                  >
                    {card.icon}
                  </div>

                  {/* TITLE */}

                  <div
                    style={{
                      fontSize: 22,

                      fontWeight: 800,

                      marginBottom: 9,
                    }}
                  >
                    {card.title}
                  </div>

                  {/* DESCRIPTION */}

                  <div
                    style={{
                      color:
                        colors.lockedText,

                      fontSize: 14,

                      lineHeight: 1.6,
                    }}
                  >
                    {card.description}
                  </div>

                  {/* LOCK MESSAGE */}

                  <div
                    style={{
                      marginTop: "auto",

                      paddingTop: 24,

                      color:
                        colors.gold,

                      fontSize: 13,

                      fontWeight: 800,
                    }}
                  >
                    🔒
                    ยังไม่เปิดใช้งาน
                  </div>
                </div>
              );
            }

            /*
             * =========================
             * ACTIVE CARD
             * =========================
             */

            return (
              <a
                key={card.title}
                href={card.href}
                target={
                  card.external
                    ? "_blank"
                    : undefined
                }
                rel={
                  card.external
                    ? "noopener noreferrer"
                    : undefined
                }
                style={{
                  textDecoration:
                    "none",

                  color:
                    colors.text,

                  background:
                    colors.card,

                  border:
                    `1px solid ${colors.border}`,

                  borderRadius:
                    20,

                  padding: 24,

                  minHeight:
                    220,

                  display: "flex",

                  flexDirection:
                    "column",

                  boxShadow:
                    isMorning
                      ? "0 12px 30px rgba(74,55,30,.06)"
                      : "0 14px 30px rgba(0,0,0,.12)",

                  cursor:
                    "pointer",

                  transition:
                    "transform .2s ease, box-shadow .2s ease",
                }}
              >
                {/* ICON */}

                <div
                  style={{
                    width: 56,
                    height: 56,

                    borderRadius: 16,

                    background:
                      colors.softGold,

                    display: "flex",

                    alignItems:
                      "center",

                    justifyContent:
                      "center",

                    fontSize: 28,

                    marginBottom: 22,
                  }}
                >
                  {card.icon}
                </div>

                {/* TITLE */}

                <div
                  style={{
                    fontSize: 22,

                    fontWeight: 800,

                    marginBottom: 9,
                  }}
                >
                  {card.title}
                </div>

                {/* DESCRIPTION */}

                <div
                  style={{
                    color:
                      colors.muted,

                    fontSize: 14,

                    lineHeight: 1.6,
                  }}
                >
                  {card.description}
                </div>

                {/* CTA */}

                <div
                  style={{
                    marginTop:
                      "auto",

                    paddingTop: 24,

                    color:
                      colors.gold,

                    fontSize: 13,

                    fontWeight: 800,
                  }}
                >
                  เปิดใช้งาน →
                </div>
              </a>
            );
          })}
        </div>

        {/* =========================
            FOOTER
        ========================== */}

        <footer
          style={{
            marginTop: 46,

            textAlign:
              "center",

            color:
              colors.muted,

            fontSize: 12,

            lineHeight: 1.6,
          }}
        >
          Royal Partner · เครื่องมือการทำงานสำหรับตัวแทน
        </footer>
      </div>
    </main>
  );
}

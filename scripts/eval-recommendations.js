const BASE = process.env.API_URL || "http://localhost:5000/api";

const profiles = [
  { name: "Frontend React student", techStack: ["React", "JavaScript", "Node.js"] },
  { name: "AI/ML Python student", techStack: ["Python", "AI", "Machine Learning"] },
  { name: "Full-stack MERN student", techStack: ["React", "Node.js", "MongoDB", "Express"] }
];

const run = async () => {
  for (const profile of profiles) {
    const res = await fetch(`${BASE}/hackathons/recommend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ techStack: profile.techStack })
    });
    const data = await res.json();
    console.log(`\n== ${profile.name} ==`);
    if (!res.ok) {
      console.log("ERROR", res.status, data.message);
      continue;
    }
    for (const rec of (data.recommendations || []).slice(0, 3)) {
      console.log(`- ${rec.matchLabel || "n/a"} | ${rec.name}`);
      console.log(`  matched: ${[...(rec.matchedTech || []), ...(rec.matchedSkills || [])].join(", ") || "none"}`);
      console.log(`  url: ${rec.officialUrl}`);
    }
  }
};

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});

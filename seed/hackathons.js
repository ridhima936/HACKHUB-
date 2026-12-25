const mongoose = require("mongoose");
const Hackathon = require("../models/Hackathon");
require("dotenv").config({ quiet: true });

// Real Unstop hackathon listings (URLs point to the specific hackathon page).
// Deadlines/modes should be updated when re-seeding with current opportunities.
const hackathons = [
    {
        name: "Build Setu 2026: National Prototype & AI Hackathon",
        description: "A multi-stage online hackathon by Gyan Setu where teams build practical AI and prototype solutions for real-world problem statements.",
        techStack: ["React", "Node.js", "Python", "AI", "MongoDB"],
        skills: ["Artificial Intelligence", "Machine Learning", "Full Stack", "Problem Solving"],
        platform: "Unstop",
        officialUrl: "https://unstop.com/hackathons/build-setu-2026-national-prototype-ai-hackathon-gyan-setu-1837448",
        githubUrl: null,
        vercelUrl: null,
        deadline: "2026-12-30"
    },
    {
        name: "VYTRON'26 Hackathon",
        description: "A national-level online hackathon by Droidecks focused on building real-world solutions across AI, web, cybersecurity, blockchain, IoT, and cloud.",
        techStack: ["React", "Node.js", "Python", "AI", "Blockchain"],
        skills: ["Web Development", "Cybersecurity", "Machine Learning", "Problem Solving"],
        platform: "Unstop",
        officialUrl: "https://unstop.com/hackathons/vytron26-droidecks-1786652",
        githubUrl: null,
        vercelUrl: null,
        deadline: "2026-12-31"
    },
    {
        name: "CodewithChat AI Dev Challenge: Build, Launch & Monetize with Vibe Coding",
        description: "An online challenge by CodewithChat for building and launching AI-powered web products with a focus on product thinking and monetization.",
        techStack: ["React", "TypeScript", "Python", "AI"],
        skills: ["Artificial Intelligence", "Web Development", "Product Thinking", "Software Development"],
        platform: "Unstop",
        officialUrl: "https://unstop.com/hackathons/codewithchat-ai-dev-challenge-build-launch-monetize-with-vibe-coding-codewithchat-1769081",
        githubUrl: null,
        vercelUrl: null,
        deadline: "2026-10-29"
    },
    {
        name: "AI Vibeathon 2026: 24-Hour AI Hackathon",
        description: "A 24-hour AI hackathon by DotRepo where teams build functional AI-powered prototypes across mobility, smart living, productivity, and developer tools.",
        techStack: ["Python", "AI", "React", "Node.js"],
        skills: ["Artificial Intelligence", "Machine Learning", "Generative AI", "Problem Solving"],
        platform: "Unstop",
        officialUrl: "https://unstop.com/hackathons/ai-vibeathon-2026-24-hour-ai-hackathon-dotrepo-1789431",
        githubUrl: null,
        vercelUrl: null,
        deadline: "2026-11-24"
    },
    {
        name: "The Code Vibes Hackathon 2.0",
        description: "A national-level online hackathon by THE CODE VIBES covering AI/ML, web development, app development, cybersecurity, and open innovation.",
        techStack: ["React", "Node.js", "Python", "AI", "JavaScript"],
        skills: ["Web Development", "App Development", "Cybersecurity", "Machine Learning"],
        platform: "Unstop",
        officialUrl: "https://unstop.com/hackathons/the-code-vibes-hackathon-20-the-code-vibes-1794889",
        githubUrl: null,
        vercelUrl: null,
        deadline: "2027-01-10"
    },
    {
        name: "CodeWarriors India 2026 - National Hackathon",
        description: "A national online hackathon by BuildX with tracks including Agentic AI and full-stack product engineering.",
        techStack: ["React", "Node.js", "MongoDB", "AI", "TypeScript"],
        skills: ["Full Stack", "Agentic AI", "Software Development", "Problem Solving"],
        platform: "Unstop",
        officialUrl: "https://unstop.com/hackathons/codewarriors-india-2026-national-hackathon-buildx-1817737",
        githubUrl: null,
        vercelUrl: null,
        deadline: "2026-12-16"
    },
    {
        name: "BuildWithBold India 2026 - National Hackathon",
        description: "A BuildX national hackathon focused on Agentic AI and full-stack product engineering, with idea, development, and final improvement rounds.",
        techStack: ["React", "Node.js", "MongoDB", "AI", "Express"],
        skills: ["Full Stack", "Agentic AI", "Product Engineering", "Problem Solving"],
        platform: "Unstop",
        officialUrl: "https://unstop.com/hackathons/buildwithbold-india-2026-national-hackathon-buildx-1832178",
        githubUrl: null,
        vercelUrl: null,
        deadline: "2026-12-28"
    },
    {
        name: "National Online Hackathon 2026",
        description: "A free online hackathon by EDXcellence LLP covering AI/ML, data science, full-stack web development, cybersecurity, IoT, and open innovation.",
        techStack: ["Python", "React", "Node.js", "MongoDB", "AI"],
        skills: ["Data Science", "Web Development", "Cybersecurity", "Machine Learning"],
        platform: "Unstop",
        officialUrl: "https://unstop.com/hackathons/national-online-hackathon-2026-edxcellence-llp-1790680",
        githubUrl: null,
        vercelUrl: null,
        deadline: "2026-11-30"
    }
];

const seed = async () => {
    if (!process.env.MONGO_URI) {
        console.error("MONGO_URI is not set. Add it to your .env file (see .env.example).");
        process.exit(1);
    }

    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB connected");

        await Hackathon.deleteMany({});
        console.log("Old hackathons deleted");

        const saved = await Hackathon.insertMany(hackathons);
        console.log(`Inserted ${saved.length} hackathons`);
    } catch (error) {
        console.error("Hackathon seed error:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.connection.close().catch(() => {});
    }
};

seed();

const COMPANIES = [
    "Infosys", "TCS", "Wipro", "Accenture", "Capgemini", "Cognizant",
    "IBM", "Oracle", "SAP", "Dell",
    "Amazon", "Flipkart", "Swiggy", "Zomato", "Razorpay", "PhonePe", "Paytm", "CRED",
    "Zoho", "Freshworks", "Juspay", "Zerodha", "Groww", "HackerRank", "BrowserStack",
    "Postman", "Urban Company", "Meesho", "Dunzo", "ShareChat"
];

const ROLES = [
    "SDE Intern", "Graduate Engineer Trainee", "Junior Backend Developer",
    "Frontend Intern", "QA Intern", "Data Analyst Intern",
    "Java Developer", "Python Developer", "React Developer",
    "Full Stack Engineer", "DevOps Intern", "Product Analyst"
];

const LOCATIONS = [
    "Bangalore", "Hyderabad", "Pune", "Gurgaon", "Noida", "Chennai", "Mumbai", "Remote"
];

const MODES = ["Onsite", "Hybrid", "Remote"];

const EXPERIENCES = ["Fresher", "0-1 Years", "1-3 Years", "3-5 Years"];

const SKILLS_BY_ROLE = {
    "SDE Intern": ["Java", "DSA", "SQL", "OOPs"],
    "Graduate Engineer Trainee": ["C++", "Python", "SQL", "Communication"],
    "Junior Backend Developer": ["Node.js", "Express", "MongoDB", "AWS"],
    "Frontend Intern": ["React", "JavaScript", "HTML/CSS", "Git"],
    "QA Intern": ["Selenium", "Java", "Manual Testing", "JIRA"],
    "Data Analyst Intern": ["Python", "SQL", "Excel", "Tableau"],
    "Java Developer": ["Java", "Spring Boot", "Hibernate", "Microservices"],
    "Python Developer": ["Python", "Django", "Flask", "PostgreSQL"],
    "React Developer": ["React", "Redux", "TypeScript", "Tailwind"],
    "Full Stack Engineer": ["MERN Stack", "AWS", "Docker", "Redis"],
    "DevOps Intern": ["Linux", "Docker", "Jenkins", "Bash"],
    "Product Analyst": ["SQL", "Python", "Business Intelligence", "A/B Testing"]
};

const SALARIES = [
    "3–5 LPA", "6–10 LPA", "10–18 LPA", "₹15k–₹40k/month", "₹20k–₹50k/month", "5–8 LPA", "12–20 LPA"
];

const SOURCES = ["LinkedIn", "Naukri", "Indeed", "Instahyre", "Hirist"];

const DESCRIPTIONS = [
    "We are looking for a passionate developer to join our engineering team. You will work on scalable systems and collaborate with cross-functional teams.",
    "Great opportunity for freshers to kickstart their career in a high-growth environment. Mentorship will be provided by senior engineers.",
    "Join our team to build next-gen products. Strong problem-solving skills and a solid understanding of data structures are required.",
    "We need someone who loves coding and is eager to learn new technologies. You will be responsible for developing and maintaining high-quality software.",
    "Be part of a dynamic team working on cutting-edge technologies. You will contribute to all phases of the development lifecycle."
];

export const generateJobs = () => {
    const jobs = [];
    for (let i = 1; i <= 60; i++) {
        const role = ROLES[Math.floor(Math.random() * ROLES.length)];
        const company = COMPANIES[Math.floor(Math.random() * COMPANIES.length)];
        const location = LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)];
        const mode = location === "Remote" ? "Remote" : MODES[Math.floor(Math.random() * MODES.length)];
        const experience = EXPERIENCES[Math.floor(Math.random() * EXPERIENCES.length)];
        const skills = SKILLS_BY_ROLE[role] || ["Java", "Python", "SQL"];
        const salary = SALARIES[Math.floor(Math.random() * SALARIES.length)];
        const source = SOURCES[Math.floor(Math.random() * SOURCES.length)];
        const postedDaysAgo = Math.floor(Math.random() * 11); // 0-10 days
        const description = DESCRIPTIONS[Math.floor(Math.random() * DESCRIPTIONS.length)];

        jobs.push({
            id: `job-${i}`,
            title: role,
            company: company,
            location: location,
            mode: mode,
            experience: experience,
            skills: skills,
            source: source,
            postedDaysAgo: postedDaysAgo,
            salaryRange: salary,
            applyUrl: "https://www.linkedin.com/jobs", // Placeholder
            description: description
        });
    }

    // Sort by postedDaysAgo (newest first)
    return jobs.sort((a, b) => a.postedDaysAgo - b.postedDaysAgo);
};

export const jobsData = generateJobs();

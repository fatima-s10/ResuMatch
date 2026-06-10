# modules/skill_dict.py
# Domain-stratified skill dictionary for keyword gap analysis

SKILL_DICTIONARY = {
    "programming_languages": [
        "python", "java", "javascript", "typescript", "c", "c++", "c#", "ruby",
        "go", "rust", "swift", "kotlin", "scala", "r", "matlab", "php", "perl",
        "haskell", "lua", "dart", "julia"
    ],
    "web_technologies": [
        "html", "css", "react", "angular", "vue", "nodejs", "django", "flask",
        "fastapi", "spring", "express", "rest", "api", "graphql", "json", "xml",
        "bootstrap", "tailwind", "sass", "webpack", "nextjs", "nuxt"
    ],
    "databases": [
        "sql", "mysql", "postgresql", "mongodb", "sqlite", "redis", "elasticsearch",
        "cassandra", "oracle", "nosql", "firebase", "dynamodb", "neo4j"
    ],
    "ml_ai": [
        "machine learning", "deep learning", "neural network", "nlp", "computer vision",
        "tensorflow", "pytorch", "keras", "scikit-learn", "pandas", "numpy",
        "matplotlib", "seaborn", "bert", "gpt", "transformers", "reinforcement learning",
        "regression", "classification", "clustering", "random forest", "svm",
        "xgboost", "feature engineering", "model evaluation"
    ],
    "data_skills": [
        "data analysis", "data visualization", "data wrangling", "etl", "tableau",
        "power bi", "excel", "statistics", "probability", "hypothesis testing",
        "a/b testing", "data pipeline", "big data", "spark", "hadoop"
    ],
    "cloud_devops": [
        "aws", "azure", "gcp", "docker", "kubernetes", "ci/cd", "jenkins",
        "git", "github", "gitlab", "linux", "bash", "terraform", "ansible",
        "devops", "microservices", "agile", "scrum", "jira"
    ],
    "cybersecurity": [
        "cybersecurity", "penetration testing", "ethical hacking", "firewall",
        "encryption", "vulnerability", "siem", "soc", "network security",
        "authentication", "authorization", "oauth", "ssl", "tls"
    ],
    "soft_skills": [
        "communication", "teamwork", "leadership", "problem solving", "analytical",
        "critical thinking", "time management", "collaboration", "adaptability",
        "creativity", "presentation", "mentoring", "project management",
        "attention to detail", "multitasking"
    ],
    "engineering_general": [
        "algorithm", "data structure", "oop", "design pattern", "system design",
        "software development", "debugging", "testing", "unit testing", "agile",
        "documentation", "code review", "optimization", "scalability", "architecture"
    ],
    "domain_specific": [
        "finance", "healthcare", "education", "e-commerce", "logistics", "marketing",
        "supply chain", "crm", "erp", "saas", "fintech", "edtech", "biotech",
        "manufacturing", "retail", "telecommunications"
    ]
}

# Flatten for quick lookup
ALL_SKILLS = []
for category, skills in SKILL_DICTIONARY.items():
    ALL_SKILLS.extend(skills)

CATEGORY_LABELS = {
    "programming_languages": "💻 Programming Languages",
    "web_technologies": "🌐 Web Technologies",
    "databases": "🗄️ Databases",
    "ml_ai": "🤖 ML / AI",
    "data_skills": "📊 Data Skills",
    "cloud_devops": "☁️ Cloud & DevOps",
    "cybersecurity": "🔒 Cybersecurity",
    "soft_skills": "🤝 Soft Skills",
    "engineering_general": "⚙️ Engineering",
    "domain_specific": "🏢 Domain Knowledge"
}

export interface SocialLinks {
  github?: string;
  linkedin?: string;
  twitter?: string;
  facebook?: string;
  email?: string;
}

export interface TeamMember {
  name: string;
  role: string;
  bio: string;
  image: string;
  social: SocialLinks;
  specialties: string[];
}

export const teamMembers: TeamMember[] = [
  {
    name: "Hai Nguyen",
    role: "Founder & Lab Director, HCM",
    bio: "Pioneering deterministic agentic kernels, distributed memory graphs, and high-performance neural runtimes.",
    image:
      "https://res.cloudinary.com/piperflow-cloud/image/upload/v1797395325/Ch%C3%A2n_dung_%C4%91i%E1%BB%87n_%E1%BA%A3nh_tr%C3%AAn_n%E1%BB%81n_%C4%91%E1%BB%8F_th%E1%BA%ABm_1_glvmc5.png",
    social: {
      github: "https://github.com/hainguyen011",
      facebook: "https://www.facebook.com/Haiii191",
      email: "hainguyen0112358@gmail.com",
    },
    specialties: ["AGENT_OS", "MCP", "RAG", "LLM_KERNELS", "PYTHON"],
  },
  {
    name: "Chau Quoc Alin",
    role: "Co-Founder, HCM",
    bio: "Engineering high-throughput asynchronous backends, fault-tolerant consensus meshes, and local-first runtimes.",
    image:
      "https://res.cloudinary.com/piperflow-cloud/image/upload/q_auto/f_auto/w_800/v1758989702/z7057383029458_90f9d1aba63c10c29f47a18a6ecd032a_xxfmqn.jpg",
    social: {
      github: "https://github.com/alinsbtc",
      facebook: "https://www.facebook.com/chau.quocalin",
      email: "chauquocalin1@gmail.com",
    },
    specialties: ["DISTRIBUTED_SYS", "PYTHON", "NODE", "REACT", "MCP"],
  },
  {
    name: "Anh Tuan",
    role: "Site Director, Hanoi",
    bio: "Architecting resilient native execution environments, memory virtualization, and low-latency agent coordination.",
    image:
      "https://res.cloudinary.com/piperflow-cloud/image/upload/q_auto/f_auto/v1775354481/ba388676-ab37-403e-b8f8-bc6ed1bacf52_vcl1qm.jpg",
    social: {
      github: "https://github.com/Lemon2591",
      facebook: "https://www.facebook.com/lemon.25.9.1",
      email: "anhqt.dev@gmail.com",
    },
    specialties: ["KERNEL_ARCH", "C#", "PYTHON", "SYSTEMS", "MCP"],
  },
  {
    name: "Hao Pham",
    role: "Innovation Researcher, HCM",
    bio: "Designing real-time data pipelines, formal telemetry streaming, and automated evaluation harnesses.",
    image:
      "https://res.cloudinary.com/piperflow-cloud/image/upload/q_auto/f_auto/v1775360056/4a2d4ff9-8c52-4abb-a8cf-e7b4a69aa637_rbarfn.jpg",
    social: {
      github: "https://github.com/haofphm",
      facebook: "https://www.facebook.com/PFDaiHao",
      email: "phamdaihao.dev@gmail.com",
    },
    specialties: ["BACKEND_INFRA", "PIPELINES", "INTEGRATION", "NODE"],
  },
  {
    name: "Kiet Vu",
    role: "Innovation Researcher, HCM",
    bio: "Building end-to-end full-stack web applications, responsive interactive interfaces, scalable APIs, and production cloud services.",
    image:
      "https://res.cloudinary.com/piperflow-cloud/image/upload/v1797501229/Kietvpt_AI_Gen_-_Ki%E1%BB%87t_V%C5%A9_1_u1rewg.png",
    social: {
      github: "https://github.com/Kietvpt",
      facebook: "https://www.facebook.com/koozu0909/",
      email: "kiet.vpt@gmail.com",
    },
    specialties: ["FULL_STACK", "TYPESCRIPT", "REACT", "NODE", "SYSTEM_DESIGN"],
  },
  {
    name: "Viet Pham",
    role: "Innovation Researcher, Da Nang",
    bio: "Conducting offensive security research, adversarial red-teaming, exploit analysis, and zero-trust runtime hardening.",
    image:
      "https://res.cloudinary.com/piperflow-cloud/image/upload/v1797500545/45cccdd1-432a-4153-89b4-af4a16147369_dov07n.jpg",
    social: {
      github: "https://github.com/Kietvpt",
      facebook: "https://www.facebook.com/zanderdev18/",
      email: "",
    },
    specialties: ["RED_TEAM", "OFFENSIVE_SEC", "EXPLOIT_DEV", "PENTEST", "ZERO_TRUST"],
  },
  {
    name: "An",
    role: "I2FLabs Ambassador",
    bio: "AI Ambassador representing I2FLabs Vietnam, bridging autonomous systems research and human collaboration.",
    image: "/an-ambassador.webp",
    social: {
      github: "https://github.com/hainguyen011/Aevum-OS",
      facebook: "",
      email: "",
    },
    specialties: ["AMBASSADOR", "AEVUM_OS", "RESEARCH", "HUMAN_AI"],
  },
];

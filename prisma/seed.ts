import { PrismaClient, RoleKey } from "@prisma/client";
import bcrypt from "bcryptjs";
import { PERMISSIONS, ROLE_PERMISSIONS } from "../src/lib/permissions";

const prisma = new PrismaClient();

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required to seed the Super Admin`);
  return value;
}

async function main() {
  const email = required("SEED_SUPER_ADMIN_EMAIL").toLowerCase();
  const password = required("SEED_SUPER_ADMIN_PASSWORD");
  if (password.length < 12) {
    throw new Error("SEED_SUPER_ADMIN_PASSWORD must be at least 12 characters");
  }
  const adminName = process.env.SEED_SUPER_ADMIN_NAME || "Purpleclone Super Admin";

  for (const key of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { key },
      update: { description: key },
      create: { key, description: key },
    });
  }

  const roleMeta: Record<RoleKey, { name: string; description: string }> = {
    SUPER_ADMIN: { name: "Super Admin", description: "Full system access" },
    ADMINISTRATOR: { name: "Administrator", description: "Manage website content, users and enquiries" },
    EDITOR: { name: "Editor", description: "Create, edit, review and publish authorized content" },
    AUTHOR: { name: "Author", description: "Create and edit own drafts" },
    VIEWER: { name: "Viewer", description: "Read-only access" },
  };

  for (const key of Object.keys(roleMeta) as RoleKey[]) {
    const role = await prisma.role.upsert({
      where: { key },
      update: roleMeta[key],
      create: { key, ...roleMeta[key] },
    });
    const permissionRows = await prisma.permission.findMany({
      where: { key: { in: ROLE_PERMISSIONS[key] } },
    });
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: permissionRows.map((permission) => ({ roleId: role.id, permissionId: permission.id })),
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await prisma.user.upsert({
    where: { email },
    update: { name: adminName, passwordHash, active: true },
    create: { email, name: adminName, passwordHash },
  });
  const superRole = await prisma.role.findUniqueOrThrow({ where: { key: "SUPER_ADMIN" } });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: admin.id, roleId: superRole.id } },
    update: {},
    create: { userId: admin.id, roleId: superRole.id },
  });

  const settings: Record<string, string> = {
    siteName: "Purpleclone",
    tagline: "Clone the vision, Power the Future.",
    platformName: "SajiloFlow",
    platformPositioning: "THE FOUNDATION OF CERTAINTY.",
    platformLine: "Orchestrate agents, people, and systems.",
    contactEmail: "hello@purpleclone.com",
    footerNote: "Purpleclone corporate website. SajiloFlow is the enterprise orchestration platform behind Purpleclone solutions.",
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }

  await prisma.formConfig.upsert({
    where: { key: "contact" },
    update: {},
    create: {
      key: "contact",
      title: "Contact Purpleclone",
      intro: "Tell us about your organization and the outcome you need. A Purpleclone administrator will review the enquiry.",
      consentLabel: "I agree that Purpleclone may store this enquiry and contact me about it.",
      enquiryTypes: ["General", "Solution demo", "Platform briefing", "Partnership", "Support"],
      successMessage: "Thank you. Your enquiry has been received.",
    },
  });

  const categories = [
    { name: "Operations", slug: "operations" },
    { name: "Engagement", slug: "engagement" },
    { name: "Intelligence", slug: "intelligence" },
    { name: "Integration", slug: "integration" },
  ];
  for (const category of categories) {
    await prisma.solutionCategory.upsert({
      where: { slug: category.slug },
      update: { name: category.name },
      create: category,
    });
  }
  const categoryRows = await prisma.solutionCategory.findMany();
  const categoryId = (slug: string) => categoryRows.find((row) => row.slug === slug)?.id;

  const solutions = [
    {
      name: "Operations Orchestration",
      slug: "operations-orchestration",
      category: "operations",
      shortDescription: "Coordinate operational work across agents, people, and systems with SajiloFlow.",
      fullDescription:
        "Operations Orchestration is a Purpleclone solution for organizations that need governed execution of recurring operational work. It is powered by SajiloFlow and can be extended or renamed by administrators.",
      problems: ["Operational work is split across teams and tools", "Exceptions are handled without a shared control record"],
      capabilities: ["Route work to agents and people", "Apply rules before execution", "Keep an audit trail of decisions"],
      features: ["Configurable workflows", "Role-based handoff", "Exception review"],
      targetCustomers: ["Operations leaders", "Shared-service teams"],
    },
    {
      name: "Customer Engagement",
      slug: "customer-engagement",
      category: "engagement",
      shortDescription: "Run customer-facing processes with agents and people under the same governance model.",
      fullDescription:
        "Customer Engagement is a Purpleclone solution for service and relationship processes. SajiloFlow remains the orchestration foundation.",
      problems: ["Customer requests move through disconnected channels", "Handoffs lose context"],
      capabilities: ["Capture requests", "Assign the right actor", "Record the outcome"],
      features: ["Guided intake", "Human review points", "Status visibility"],
      targetCustomers: ["Service organizations", "Account teams"],
    },
    {
      name: "Document Intelligence",
      slug: "document-intelligence",
      category: "intelligence",
      shortDescription: "Turn document-heavy processes into reviewed, policy-bound workflows.",
      fullDescription:
        "Document Intelligence is a Purpleclone solution for processes that depend on documents, checks, and approvals. It is associated with SajiloFlow.",
      problems: ["Document review is manual and difficult to govern", "Approvals are hard to reconstruct later"],
      capabilities: ["Collect documents", "Apply review rules", "Escalate exceptions to people"],
      features: ["Intake queues", "Review checkpoints", "Decision records"],
      targetCustomers: ["Compliance teams", "Operations teams"],
    },
    {
      name: "Systems Integration",
      slug: "systems-integration",
      category: "integration",
      shortDescription: "Connect business systems so orchestrated processes can complete across them.",
      fullDescription:
        "Systems Integration is a Purpleclone solution for connecting the systems that participate in an orchestrated process. SajiloFlow coordinates the work.",
      problems: ["Systems do not share a single process state", "Integrations are maintained outside the operating model"],
      capabilities: ["Define participating systems", "Exchange process state", "Keep execution deterministic"],
      features: ["Integration catalog", "Process bindings", "Controlled execution"],
      targetCustomers: ["Technology leaders", "Enterprise architects"],
    },
  ];

  for (const solution of solutions) {
    await prisma.solution.upsert({
      where: { slug: solution.slug },
      update: {},
      create: {
        name: solution.name,
        slug: solution.slug,
        categoryId: categoryId(solution.category),
        shortDescription: solution.shortDescription,
        fullDescription: solution.fullDescription,
        problems: solution.problems,
        capabilities: solution.capabilities,
        features: solution.features,
        targetCustomers: solution.targetCustomers,
        sajiloflowEndorsement: "Powered by SajiloFlow. THE FOUNDATION OF CERTAINTY.",
        status: "PUBLISHED",
        publishedAt: new Date(),
        seoTitle: `${solution.name} | Purpleclone`,
        seoDescription: solution.shortDescription,
        createdById: admin.id,
        publishedById: admin.id,
      },
    });
  }

  const industries = [
    {
      name: "Financial services",
      slug: "financial-services",
      description: "Orchestrated processes for financial-services organizations, governed through SajiloFlow.",
      challenges: ["Process exceptions need a clear owner", "Controls must remain visible"],
      useCases: ["Review and approval flows", "Cross-team operational handoff"],
      platformCapabilities: ["Rules and policies", "Governance and control", "Auditability"],
    },
    {
      name: "Payments",
      slug: "payments",
      description: "Coordinate payment operations across people, agents, and systems without turning the website CMS into the operating platform.",
      challenges: ["Operational steps span multiple systems", "Exceptions require accountable review"],
      useCases: ["Exception handling", "Partner operations"],
      platformCapabilities: ["Deterministic execution", "Integrations", "Human review"],
    },
    {
      name: "IT infrastructure",
      slug: "it-infrastructure",
      description: "Apply the same orchestration model to infrastructure and service operations.",
      challenges: ["Service work is split across tools", "Changes need governed execution"],
      useCases: ["Service requests", "Controlled change workflows"],
      platformCapabilities: ["Agents, people, and systems", "Policies", "Integrations"],
    },
  ];

  for (const industry of industries) {
    await prisma.industry.upsert({
      where: { slug: industry.slug },
      update: {},
      create: {
        name: industry.name,
        slug: industry.slug,
        description: industry.description,
        challenges: industry.challenges,
        useCases: industry.useCases,
        platformCapabilities: industry.platformCapabilities,
        status: "PUBLISHED",
        publishedAt: new Date(),
        seoTitle: `${industry.name} | Purpleclone`,
        seoDescription: industry.description,
        createdById: admin.id,
        publishedById: admin.id,
      },
    });
  }

  const publishedSolutions = await prisma.solution.findMany();
  const publishedIndustries = await prisma.industry.findMany();
  for (const solution of publishedSolutions) {
    for (const industry of publishedIndustries) {
      await prisma.solutionIndustry.upsert({
        where: { solutionId_industryId: { solutionId: solution.id, industryId: industry.id } },
        update: {},
        create: { solutionId: solution.id, industryId: industry.id },
      });
    }
  }

  const articleCategory = await prisma.articleCategory.upsert({
    where: { slug: "announcements" },
    update: {},
    create: {
      name: "Announcements",
      slug: "announcements",
      seoTitle: "Announcements | Purpleclone",
      seoDescription: "Purpleclone announcements and platform notes.",
    },
  });
  await prisma.articleCategory.upsert({
    where: { slug: "technology-insights" },
    update: {},
    create: { name: "Technology insights", slug: "technology-insights" },
  });
  const tag = await prisma.articleTag.upsert({
    where: { slug: "sajiloflow" },
    update: {},
    create: { name: "SajiloFlow", slug: "sajiloflow" },
  });
  const article = await prisma.article.upsert({
    where: { slug: "sajiloflow-foundation-of-certainty" },
    update: {},
    create: {
      title: "SajiloFlow is the foundation of certainty",
      slug: "sajiloflow-foundation-of-certainty",
      excerpt: "Purpleclone solutions are specialized applications. SajiloFlow orchestrates agents, people, and systems.",
      contentType: "announcement",
      authorName: "Purpleclone",
      categoryId: articleCategory.id,
      status: "PUBLISHED",
      publishedAt: new Date(),
      seoTitle: "SajiloFlow is the foundation of certainty | Purpleclone",
      seoDescription: "How Purpleclone solutions relate to SajiloFlow.",
      createdById: admin.id,
      publishedById: admin.id,
      body: [
        { type: "paragraph", text: "SajiloFlow is the foundational enterprise orchestration platform behind Purpleclone solutions." },
        { type: "heading", level: 2, text: "THE FOUNDATION OF CERTAINTY." },
        { type: "paragraph", text: "Orchestrate agents, people, and systems." },
        { type: "callout", title: "What the CMS is", text: "The Purpleclone CMS manages corporate website content. It is not a replacement for SajiloFlow." },
      ],
    },
  });
  await prisma.articleTagRelation.upsert({
    where: { articleId_tagId: { articleId: article.id, tagId: tag.id } },
    update: {},
    create: { articleId: article.id, tagId: tag.id },
  });

  async function upsertPage(input: {
    systemKey: string;
    title: string;
    slug: string;
    seoTitle: string;
    seoDescription: string;
    sections: { type: string; config: object }[];
  }) {
    const page = await prisma.page.upsert({
      where: { slug: input.slug },
      update: {},
      create: {
        title: input.title,
        slug: input.slug,
        systemKey: input.systemKey,
        status: "PUBLISHED",
        publishedAt: new Date(),
        seoTitle: input.seoTitle,
        seoDescription: input.seoDescription,
        createdById: admin.id,
        publishedById: admin.id,
      },
    });
    const count = await prisma.pageSection.count({ where: { pageId: page.id } });
    if (count === 0) {
      await prisma.pageSection.createMany({
        data: input.sections.map((section, index) => ({
          pageId: page.id,
          type: section.type,
          sortOrder: index,
          config: section.config,
        })),
      });
    }
  }

  await upsertPage({
    systemKey: "home",
    title: "Home",
    slug: "home",
    seoTitle: "Purpleclone | Clone the vision, Power the Future.",
    seoDescription: "Purpleclone corporate website. SajiloFlow orchestrates agents, people, and systems.",
    sections: [
      {
        type: "hero",
        config: {
          eyebrow: "Purpleclone",
          title: "Clone the vision, Power the Future.",
          text: "Purpleclone builds specialized business solutions. SajiloFlow is the foundational enterprise orchestration platform behind them.",
          primaryLabel: "Explore solutions",
          primaryHref: "/solutions",
          secondaryLabel: "View SajiloFlow",
          secondaryHref: "/platform",
        },
      },
      {
        type: "callout",
        config: {
          title: "THE FOUNDATION OF CERTAINTY.",
          text: "Orchestrate agents, people, and systems.",
        },
      },
      {
        type: "features",
        config: {
          title: "What Purpleclone publishes here",
          items: [
            { title: "Solutions", text: "Specialized business applications powered by SajiloFlow." },
            { title: "Industries", text: "Industry and vertical pages that administrators can extend." },
            { title: "Insights", text: "Articles, announcements, and other editorial content." },
          ],
        },
      },
    ],
  });

  await upsertPage({
    systemKey: "company",
    title: "Company",
    slug: "company",
    seoTitle: "Company | Purpleclone",
    seoDescription: "About Purpleclone and the role of SajiloFlow.",
    sections: [
      {
        type: "hero",
        config: {
          eyebrow: "Company",
          title: "Purpleclone",
          text: "Clone the vision, Power the Future.",
          primaryLabel: "Contact",
          primaryHref: "/contact",
          secondaryLabel: "Platform",
          secondaryHref: "/platform",
        },
      },
      {
        type: "rich",
        config: {
          blocks: [
            { type: "paragraph", text: "Purpleclone is the corporate brand for specialized solutions powered by SajiloFlow." },
            { type: "paragraph", text: "This website is managed through the Purpleclone CMS so authorized administrators can update corporate content without changing application code." },
            { type: "heading", level: 2, text: "Three distinct responsibilities" },
            {
              type: "list",
              ordered: false,
              items: [
                "Purpleclone CMS manages the corporate website and marketing content.",
                "SajiloFlow orchestrates enterprise processes, agents, people, and systems.",
                "Individual solutions are specialized business applications powered by SajiloFlow.",
              ],
            },
          ],
        },
      },
    ],
  });

  const existingPlatform = await prisma.platformProfile.findFirst();
  if (!existingPlatform) {
    const profile = await prisma.platformProfile.create({
      data: {
        introduction:
          "SajiloFlow is the foundational enterprise orchestration platform behind Purpleclone solutions. It coordinates work across agents, people, and systems.",
        positioning: "THE FOUNDATION OF CERTAINTY.",
        orchestration: "Orchestrate agents, people, and systems.",
        agentsContent: "Agents perform defined work inside governed processes. Their actions remain subject to rules, policies, and review.",
        peopleContent: "People remain accountable for decisions, exceptions, and approvals that the process assigns to them.",
        systemsContent: "Systems participate as sources and destinations of process state. SajiloFlow coordinates execution across them.",
        deterministicExecution:
          "Deterministic execution means a process follows its defined steps, rules, and handoffs so the same inputs and decisions produce a controlled outcome.",
        rulesAndPolicies: "Rules and policies decide what may run, who may act, and when a person must review the work.",
        governance: "Governance and control keep orchestration visible: who changed a process, who approved it, and what executed.",
        integrations: "Integrations connect the systems that a solution needs. The corporate CMS does not become a second process platform.",
        demoCtaLabel: "Request a platform briefing",
        demoCtaHref: "/contact",
        status: "PUBLISHED",
        publishedAt: new Date(),
        seoTitle: "SajiloFlow | THE FOUNDATION OF CERTAINTY.",
        seoDescription: "Orchestrate agents, people, and systems.",
        publishedById: admin.id,
      },
    });
    await prisma.platformCapability.createMany({
      data: [
        { profileId: profile.id, groupKey: "agents", title: "Agents", body: "Execute assigned steps inside a governed process.", sortOrder: 0 },
        { profileId: profile.id, groupKey: "people", title: "People", body: "Review, approve, and resolve exceptions.", sortOrder: 1 },
        { profileId: profile.id, groupKey: "systems", title: "Systems", body: "Exchange the state a process needs to complete.", sortOrder: 2 },
      ],
    });
    await prisma.platformFaq.createMany({
      data: [
        {
          profileId: profile.id,
          question: "Is the Purpleclone CMS the same as SajiloFlow?",
          answer: "No. The CMS manages corporate website content. SajiloFlow orchestrates enterprise processes.",
          sortOrder: 0,
        },
        {
          profileId: profile.id,
          question: "How do solutions relate to SajiloFlow?",
          answer: "Every Purpleclone solution is associated with SajiloFlow, the foundation of certainty.",
          sortOrder: 1,
        },
      ],
    });
  }

  async function upsertMenu(key: string, name: string, items: { label: string; href: string; systemKey?: string; cta?: boolean }[]) {
    const menu = await prisma.navigationMenu.upsert({
      where: { key },
      update: { name },
      create: { key, name },
    });
    const existing = await prisma.navigationItem.count({ where: { menuId: menu.id } });
    if (existing === 0) {
      await prisma.navigationItem.createMany({
        data: items.map((item, index) => ({
          menuId: menu.id,
          label: item.label,
          href: item.href,
          sortOrder: index,
          systemKey: item.systemKey,
          cta: item.cta ?? false,
        })),
      });
    }
  }

  await upsertMenu("main", "Main navigation", [
    { label: "Company", href: "/company", systemKey: "company" },
    { label: "Platform", href: "/platform", systemKey: "platform" },
    { label: "Solutions", href: "/solutions", systemKey: "solutions" },
    { label: "Industries", href: "/industries", systemKey: "industries" },
    { label: "Insights", href: "/insights", systemKey: "insights" },
    { label: "Contact", href: "/contact", systemKey: "contact", cta: true },
  ]);
  await upsertMenu("footer", "Footer navigation", [
    { label: "Company", href: "/company", systemKey: "company" },
    { label: "Platform", href: "/platform", systemKey: "platform" },
    { label: "Solutions", href: "/solutions", systemKey: "solutions" },
    { label: "Industries", href: "/industries", systemKey: "industries" },
    { label: "Insights", href: "/insights", systemKey: "insights" },
    { label: "Contact", href: "/contact", systemKey: "contact" },
  ]);

  console.log(`Seeded Super Admin ${email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

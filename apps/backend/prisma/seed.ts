import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@promptvault.com' },
    update: {},
    create: {
      email: 'admin@promptvault.com',
      passwordHash: adminPassword,
      name: 'Admin User',
      role: 'ADMIN',
      emailVerified: true,
    },
  });

  await prisma.userPreferences.upsert({
    where: { userId: admin.id },
    update: {},
    create: {
      userId: admin.id,
      theme: 'dark',
    },
  });

  const templates = [
    {
      title: 'Blog Post Writer',
      content: 'Write a comprehensive blog post about {{topic}}. Include an engaging introduction, 3-5 main points with examples, and a strong conclusion. Target audience: {{audience}}. Tone: {{tone}}.',
      description: 'Create well-structured blog posts on any topic',
      tags: ['writing', 'blog', 'content'],
      modelRecommendation: 'gpt-4',
      variables: [
        { name: 'topic', description: 'The main topic of the blog post' },
        { name: 'audience', description: 'Target audience' },
        { name: 'tone', description: 'Writing tone (e.g., professional, casual)' },
      ],
    },
    {
      title: 'Code Reviewer',
      content: 'Review the following {{language}} code and provide feedback on:\n1. Code quality and best practices\n2. Potential bugs or issues\n3. Performance improvements\n4. Security concerns\n\nCode:\n{{code}}',
      description: 'Get detailed code reviews and improvement suggestions',
      tags: ['coding', 'review', 'development'],
      modelRecommendation: 'gpt-4-turbo',
      variables: [
        { name: 'language', description: 'Programming language' },
        { name: 'code', description: 'Code to review' },
      ],
    },
    {
      title: 'Marketing Copy Generator',
      content: 'Create compelling marketing copy for {{product}}. Include:\n- Catchy headline\n- Key benefits (3-5 points)\n- Call-to-action\n- Target audience: {{audience}}\n- Tone: {{tone}}',
      description: 'Generate persuasive marketing content',
      tags: ['marketing', 'copywriting', 'business'],
      modelRecommendation: 'claude-3-sonnet',
      variables: [
        { name: 'product', description: 'Product or service name' },
        { name: 'audience', description: 'Target audience' },
        { name: 'tone', description: 'Marketing tone' },
      ],
    },
    {
      title: 'Data Analysis Assistant',
      content: 'Analyze the following data and provide insights:\n\n{{data}}\n\nPlease provide:\n1. Key trends and patterns\n2. Statistical summary\n3. Actionable recommendations\n4. Visualizations suggestions',
      description: 'Get insights and analysis from your data',
      tags: ['data', 'analysis', 'business'],
      modelRecommendation: 'gpt-4',
      variables: [
        { name: 'data', description: 'Data to analyze' },
      ],
    },
    {
      title: 'Email Response Writer',
      content: 'Write a professional email response to the following:\n\n{{email}}\n\nContext: {{context}}\nTone: {{tone}}\n\nInclude appropriate greeting, clear response, and professional closing.',
      description: 'Craft professional email responses',
      tags: ['communication', 'email', 'business'],
      modelRecommendation: 'gpt-3.5-turbo',
      variables: [
        { name: 'email', description: 'Original email' },
        { name: 'context', description: 'Additional context' },
        { name: 'tone', description: 'Response tone' },
      ],
    },
  ];

  for (const template of templates) {
    await prisma.prompt.create({
      data: {
        ...template,
        userId: admin.id,
        visibility: 'PUBLIC',
        isTemplate: true,
      },
    });
  }

  console.log('✅ Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

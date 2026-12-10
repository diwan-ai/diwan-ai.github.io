// "How to add it" for each "works with" tool.
//
// Rule: steps come ONLY from official docs we read ourselves (date in `checked`).
// When we did not verify the steps of a tool, it has no `steps`: the page shows only the link to its docs.
// Never invent steps. Menu names change often, so keep the steps short and always link the source.

export const TOOL_GUIDES = {
  claude: {
    checked: '2026-12-10',
    steps: [
      {
        en: 'Claude apps (Pro and Max): open Customize > Connectors, click "+ Add", then "Add custom connector". Paste the MCP server URL (HTTPS), check the sign-in method, then click "Add".',
        ar: 'تطبيقات Claude (خطة Pro وMax): افتح Customize > Connectors، واضغط "+ Add" ثم "Add custom connector". الصق رابط خادم MCP (HTTPS)، وتأكد من طريقة تسجيل الدخول، ثم اضغط "Add".',
      },
      {
        en: 'Team and Enterprise: an Owner adds the connector in Organization settings > Connectors. Members then click "Connect" in Customize > Connectors.',
        ar: 'خطة Team وEnterprise: يضيف المالك (Owner) الموصل من Organization settings > Connectors، ثم يضغط الأعضاء "Connect" في Customize > Connectors.',
      },
      {
        en: 'Claude Code, remote server:',
        ar: 'Claude Code، خادم عن بُعد:',
        code: 'claude mcp add --transport http <name> <url>',
      },
      {
        en: 'Claude Code, local server (everything after -- starts the server):',
        ar: 'Claude Code، خادم محلي (كل ما بعد -- يشغّل الخادم):',
        code: 'claude mcp add <name> -- <command> [args...]',
      },
    ],
    docs: [
      { en: 'Custom connectors (Claude Help Center)', ar: 'الموصلات المخصصة (مركز مساعدة Claude)', url: 'https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp' },
      { en: 'Connect Claude Code to tools via MCP', ar: 'ربط Claude Code بالأدوات عبر MCP', url: 'https://code.claude.com/docs/en/mcp' },
      { en: 'Using skills in Claude', ar: 'استخدام المهارات في Claude', url: 'https://support.claude.com/en/articles/12512180-using-skills-in-claude' },
    ],
  },
  chatgpt: {
    docs: [{ en: 'Connected apps in ChatGPT (OpenAI Help Center)', ar: 'التطبيقات المتصلة في ChatGPT (مركز مساعدة OpenAI)', url: 'https://help.openai.com/en/articles/11487775-connected-apps-in-chatgpt' }],
  },
  cursor: {
    docs: [{ en: 'MCP in Cursor (Cursor docs)', ar: 'MCP في Cursor (توثيق Cursor)', url: 'https://cursor.com/docs/context/mcp' }],
  },
  gemini: {
    docs: [{ en: 'MCP servers in Gemini CLI (Gemini CLI docs)', ar: 'خوادم MCP في Gemini CLI (توثيق Gemini CLI)', url: 'https://geminicli.com/docs/tools/mcp-server/' }],
  },
  'any-mcp-client': {
    docs: [{ en: 'Apps that support MCP (modelcontextprotocol.io)', ar: 'التطبيقات التي تدعم MCP (modelcontextprotocol.io)', url: 'https://modelcontextprotocol.io/clients' }],
  },
  code: {
    docs: [],
  },
};

export const toolGuide = (id) => TOOL_GUIDES[id] || { docs: [] };

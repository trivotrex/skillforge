const fs = require('fs');

let content = fs.readFileSync('src/lib/supabaseClient.ts', 'utf8');
const isCRLF = content.includes('\r\n');
let code = isCRLF ? content.replace(/\r\n/g, '\n') : content;

// 1. Fix roleData select to include role_title
code = code.replace(
  ".select('id, status, project:organizations_or_projects(id, status)')",
  ".select('id, role_title, status, project:organizations_or_projects(id, status)')"
);

// 2. Fix applicantUniversity typing
code = code.replace(
  "applicantUniversity: applicantProfile?.university?.name || 'Campus Member',",
  "applicantUniversity: (Array.isArray((applicantProfile as any)?.university) ? (applicantProfile as any)?.university[0]?.name : (applicantProfile as any)?.university?.name) || 'Campus Member',"
);

// 3. Add getApplicationMessages and sendApplicationMessage to dataService
const messagingCode = `  // --- APPLICATION MESSAGING METHODS ---
  async getApplicationMessages(applicationId: string): Promise<ApplicationMessage[]> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('application_messages')
          .select('*, sender:profiles(id, full_name, college_email)')
          .eq('application_id', applicationId)
          .order('created_at', { ascending: true });
        if (!error && data) return data as ApplicationMessage[];
      } catch {
        // Fallback to local storage if table is not yet created
      }
    }

    const all = getLocalItem<ApplicationMessage[]>(STORAGE_KEY_APP_MESSAGES, []);
    return all.filter((m) => m.application_id === applicationId);
  },

  async sendApplicationMessage(
    applicationId: string,
    senderId: string,
    content: string
  ): Promise<ApplicationMessage> {
    const newMsg: ApplicationMessage = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : \`msg-\${Date.now()}\`,
      application_id: applicationId,
      sender_id: senderId,
      content,
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('application_messages')
          .insert({
            application_id: applicationId,
            sender_id: senderId,
            content,
          })
          .select('*, sender:profiles(id, full_name, college_email)')
          .single();

        if (!error && data) return data as ApplicationMessage;
      } catch {
        // Fallback to local storage
      }
    }

    const all = getLocalItem<ApplicationMessage[]>(STORAGE_KEY_APP_MESSAGES, []);
    all.push(newMsg);
    setLocalItem(STORAGE_KEY_APP_MESSAGES, all);
    return newMsg;
  },

  // Invitations (Talent Matching Flow)`;

code = code.replace(
  "  // Invitations (Talent Matching Flow)",
  messagingCode
);

const finalContent = isCRLF ? code.replace(/\n/g, '\r\n') : code;
fs.writeFileSync('src/lib/supabaseClient.ts', finalContent, 'utf8');
console.log('Successfully patched src/lib/supabaseClient.ts!');

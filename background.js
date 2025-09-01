chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    settings: {
      autoSave: false,
      autoReply: false,
      smartInbox: false,
      blurNames: false,
      blurPhotos: false,
      blurChat: false,
      apiKey: '',
      webhookUrl: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
      maxTokens: 800,
      maxMessages: 10,
      glmModel: 'glm-4.5',
      addonScheduler: false,
      addonAnalytics: false,
      addonIntegrations: false,
      lastSynced: 'Never'
    },
    analytics: {
      totalBroadcast: 0,
      workflowExecutions: 0,
      messagesSent: 0,
      contactsSaved: 0,
      messagesReceived: 0,
      responseRate: '0%',
      activeContacts: 0,
      conversionRate: '0%'
    },
    templates: [],
    workflows: [],
    audience: {
      contacts: [],
      chats: [],
      contactsLimit: 1000,
      lastSynced: null
    }
  });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.type) {
    case 'NEW_MESSAGE':
      handleNewMessage(request.data);
      break;
    case 'SEND_BROADCAST':
      handleBroadcast(request.data);
      break;
  }
});

async function handleNewMessage(messageData) {
  const analytics = await chrome.storage.local.get('analytics') || {};
  analytics.messagesReceived = (analytics.messagesReceived || 0) + 1;
  await chrome.storage.local.set({ analytics });
  
  const settings = await chrome.storage.local.get('settings') || {};
  if (settings.settings?.autoReply) {
    const workflows = await chrome.storage.local.get('workflows') || [];
    
    for (const workflow of workflows.workflows || []) {
      if (matchCondition(workflow.condition, messageData) && workflow.action.type === 'reply') {
        await executeWorkflow(workflow, messageData);
        break;
      }
    }
  }
}

async function handleBroadcast(data) {
  const { template, recipients } = data;
  const audience = await chrome.storage.local.get('audience') || {};
  
  for (const recipientId of recipients) {
    const contact = audience.audience?.contacts?.find(c => c.id === recipientId);
    
    if (contact) {
      chrome.tabs.query({ url: 'https://web.whatsapp.com/*' }, (tabs) => {
        if (tabs.length > 0) {
          chrome.tabs.sendMessage(tabs[0].id, {
            type: 'SEND_MESSAGE',
            data: {
              message: template.content,
              contactId: contact.name
            }
          });
        }
      });
      
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
}

function matchCondition(condition, messageData) {
  switch (condition.type) {
    case 'keyword':
      return messageData.text.toLowerCase().includes(condition.value.toLowerCase());
    case 'time':
      const now = new Date();
      return now.getHours() >= parseInt(condition.value);
    case 'contact':
      return messageData.sender === condition.value;
    default:
      return false;
  }
}

async function executeWorkflow(workflow, messageData) {
  try {
    switch (workflow.action.type) {
      case 'reply':
        let replyMessage = '';
        
        if (workflow.action.source === 'template') {
          const templates = await chrome.storage.local.get('templates') || [];
          const template = templates.templates?.find(t => t.id === workflow.action.templateId);
          replyMessage = template?.content || '';
        } else if (workflow.action.source === 'glm') {
          replyMessage = await generateGLMResponse(messageData.text);
        } else if (workflow.action.source === 'custom') {
          replyMessage = workflow.action.customMessage || '';
        }
        
        if (replyMessage) {
          chrome.tabs.query({ url: 'https://web.whatsapp.com/*' }, (tabs) => {
            if (tabs.length > 0) {
              chrome.tabs.sendMessage(tabs[0].id, {
                type: 'SEND_MESSAGE',
                data: {
                  message: replyMessage,
                  contactId: messageData.sender
                }
              });
            }
          });
        }
        break;
    }
    
    workflow.executions = (workflow.executions || 0) + 1;
    
    const analytics = await chrome.storage.local.get('analytics') || {};
    analytics.workflowExecutions = (analytics.workflowExecutions || 0) + 1;
    await chrome.storage.local.set({ analytics });
  } catch (error) {
    console.error('Error executing workflow:', error);
  }
}

async function generateGLMResponse(message) {
  const settings = await chrome.storage.local.get('settings') || {};
  
  if (!settings.settings?.apiKey) {
    return 'GLM not configured. Please add your API key in settings.';
  }
  
  try {
    const response = await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${settings.settings.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: settings.settings.glmModel || 'glm-4.5',
        messages: [{ role: 'user', content: message }],
        max_tokens: settings.settings.maxTokens || 800
      })
    });
    
    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('Error calling GLM API:', error);
    return 'Sorry, I encountered an error generating a response.';
  }
}
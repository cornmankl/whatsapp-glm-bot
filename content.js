// WhatsApp Web selectors
const SELECTORS = {
  app: '#app',
  sidebar: '#side',
  main: '#main',
  chatList: '#pane-side',
  activeChat: '#main',
  messageIn: '.message-in',
  messageText: '.selectable-text',
  inputBox: 'div[contenteditable="true"][data-tab="1"]',
  sendButton: 'button[data-testid="send"]',
  contactName: '.copyable-text span[title]',
  contactPhoto: '[data-testid="contact-photo"] img',
  chatTitle: '#main header span[title]',
  groupParticipants: '[data-testid="group-participants"]',
  unreadBadge: '[data-testid="unread-count"]'
};

// Initialize bot
(function() {
  if (!document.querySelector(SELECTORS.app)) {
    setTimeout(() => location.reload(), 3000);
    return;
  }
  
  createBotUI();
  setupMessageObserver();
  applyPrivacySettings();
  
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    switch (request.type) {
      case 'SYNC_CONTACTS':
        syncContacts().then(sendResponse);
        return true;
      case 'UPDATE_PRIVACY':
        applyPrivacySettings(request.data);
        break;
      case 'SEND_MESSAGE':
        sendMessage(request.data.message, request.data.contactId);
        break;
      case 'SHOW_NOTIFICATION':
        showNotification(request.data);
        break;
    }
  });
})();

// Create bot UI overlay
function createBotUI() {
  // Create bot toggle button
  const botToggle = document.createElement('div');
  botToggle.id = 'bot-toggle';
  botToggle.innerHTML = `
    <button id="bot-toggle-btn" title="WhatsApp Bot (Ctrl+B)">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 2L2 7L12 12L22 7L12 2Z"></path>
        <path d="M2 17L12 22L22 17"></path>
        <path d="M2 12L12 17L22 12"></path>
      </svg>
    </button>
  `;
  document.body.appendChild(botToggle);
  
  // Create bot sidebar
  const botSidebar = document.createElement('div');
  botSidebar.id = 'bot-sidebar';
  botSidebar.innerHTML = `
    <div class="bot-header">
      <h2>WhatsApp Business Bot</h2>
      <button id="close-bot" title="Close (Ctrl+B)">×</button>
    </div>
    
    <div class="bot-tabs">
      <button class="bot-tab active" data-tab="dashboard">Dashboard</button>
      <button class="bot-tab" data-tab="templates">Templates</button>
      <button class="bot-tab" data-tab="workflows">Workflows</button>
      <button class="bot-tab" data-tab="audience">Audience</button>
      <button class="bot-tab" data-tab="analytics">Analytics</button>
      <button class="bot-tab" data-tab="settings">Settings</button>
    </div>
    
    <div class="bot-content">
      <!-- Dashboard Tab -->
      <div id="dashboard-tab" class="bot-tab-content active">
        <div class="stats-grid">
          <div class="stat-card">
            <h3>Total Broadcast</h3>
            <p id="total-broadcast">0</p>
          </div>
          <div class="stat-card">
            <h3>Workflow Executions</h3>
            <p id="workflow-exec">0</p>
          </div>
          <div class="stat-card">
            <h3>Messages Sent</h3>
            <p id="messages-sent">0</p>
          </div>
          <div class="stat-card">
            <h3>Contacts Saved</h3>
            <p id="contacts-saved">0</p>
          </div>
        </div>
        <div class="quick-actions">
          <button id="quick-broadcast">Quick Broadcast</button>
          <button id="sync-now">Sync Contacts Now</button>
        </div>
      </div>
      
      <!-- Templates Tab -->
      <div id="templates-tab" class="bot-tab-content">
        <div class="template-header">
          <h3>Message Templates</h3>
          <button id="add-template">+ Add Template</button>
        </div>
        <div class="template-list" id="template-list"></div>
        <div class="template-editor" id="template-editor" style="display: none;">
          <h3>Create New Template</h3>
          <input type="text" id="template-name" placeholder="Template Name">
          <select id="template-type">
            <option value="text">Text Message</option>
            <option value="media">Media Message</option>
          </select>
          <textarea id="template-content" placeholder="Enter message content"></textarea>
          <div class="template-actions">
            <button id="save-template">Save Template</button>
            <button id="cancel-template">Cancel</button>
          </div>
        </div>
      </div>
      
      <!-- Workflows Tab -->
      <div id="workflows-tab" class="bot-tab-content">
        <div class="workflow-header">
          <h3>Automation Workflows</h3>
          <button id="add-workflow">+ Add Workflow</button>
        </div>
        <div class="workflow-list" id="workflow-list"></div>
        <div class="workflow-editor" id="workflow-editor" style="display: none;">
          <h3>Create New Workflow</h3>
          <div class="condition-builder">
            <h4>If condition:</h4>
            <select id="condition-type">
              <option value="keyword">Keyword Match</option>
              <option value="time">Time-based</option>
              <option value="contact">From Specific Contact</option>
            </select>
            <input type="text" id="condition-value" placeholder="Enter value">
          </div>
          <div class="action-builder">
            <h4>Then action:</h4>
            <select id="action-type">
              <option value="reply">Send Reply</option>
              <option value="save">Save Contact</option>
              <option value="forward">Forward Message</option>
              <option value="tag">Add Tag</option>
            </select>
            <div id="action-details"></div>
          </div>
          <div class="workflow-actions">
            <button id="save-workflow">Save Workflow</button>
            <button id="cancel-workflow">Cancel</button>
          </div>
        </div>
      </div>
      
      <!-- Audience Tab -->
      <div id="audience-tab" class="bot-tab-content">
        <div class="audience-header">
          <h3>Audience Management</h3>
          <div class="audience-stats">
            <p>Contacts Limit: <span id="contacts-limit">0/0</span></p>
            <button id="download-audience">Download CSV</button>
            <button id="save-audience">Save Audience</button>
          </div>
        </div>
        <div class="audience-tabs">
          <button class="audience-tab active" data-tab="contacts">Contacts</button>
          <button class="audience-tab" data-tab="chats">Chats</button>
        </div>
        <div class="audience-content">
          <div id="contacts-list" class="audience-list active"></div>
          <div id="chats-list" class="audience-list"></div>
        </div>
      </div>
      
      <!-- Analytics Tab -->
      <div id="analytics-tab" class="bot-tab-content">
        <div class="analytics-header">
          <h3>Performance Analytics</h3>
          <select id="analytics-period">
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
        </div>
        <div class="analytics-grid">
          <div class="analytics-card">
            <h4>Message Statistics</h4>
            <canvas id="message-chart"></canvas>
          </div>
          <div class="analytics-card">
            <h4>Workflow Performance</h4>
            <canvas id="workflow-chart"></canvas>
          </div>
        </div>
        <div class="analytics-table">
          <h4>Detailed Statistics</h4>
          <table id="stats-table">
            <thead>
              <tr>
                <th>Metric</th>
                <th>Value</th>
                <th>Change</th>
              </tr>
            </thead>
            <tbody></tbody>
          </table>
        </div>
      </div>
      
      <!-- Settings Tab -->
      <div id="settings-tab" class="bot-tab-content">
        <div class="settings-section">
          <h3>Power Buttons</h3>
          <label><input type="checkbox" id="auto-save"> Auto Save Contacts</label>
          <label><input type="checkbox" id="auto-reply"> Auto Reply</label>
          <label><input type="checkbox" id="smart-inbox"> Smart Inbox</label>
        </div>
        
        <div class="settings-section">
          <h3>Privacy</h3>
          <label><input type="checkbox" id="blur-names"> Blur Contact Names</label>
          <label><input type="checkbox" id="blur-photos"> Blur Contact Photos</label>
          <label><input type="checkbox" id="blur-chat"> Blur Chat Content</label>
        </div>
        
        <div class="settings-section">
          <h3>GLM-4.5 Integration</h3>
          <input type="password" id="api-key" placeholder="Enter GLM API Key">
          <input type="url" id="webhook-url" value="https://open.bigmodel.cn/api/paas/v4/chat/completions">
          <input type="number" id="max-tokens" value="800" min="100" max="4000">
          <input type="number" id="max-messages" value="10" min="1" max="50">
          <select id="glm-model">
            <option value="glm-4.5">GLM-4.5</option>
            <option value="glm-4">GLM-4</option>
            <option value="glm-3-turbo">GLM-3-Turbo</option>
          </select>
          <button id="authenticate-glm">Authenticate</button>
        </div>
        
        <div class="settings-section">
          <h3>Contacts Synchronization</h3>
          <button id="sync-contacts">Sync Contacts Now</button>
          <p>Last synced: <span id="last-synced">Never</span></p>
        </div>
        
        <div class="settings-section">
          <h3>Add Ons</h3>
          <label><input type="checkbox" id="addon-scheduler"> Message Scheduler</label>
          <label><input type="checkbox" id="addon-analytics"> Advanced Analytics</label>
          <label><input type="checkbox" id="addon-integrations"> Third-party Integrations</label>
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(botSidebar);
  setupBotEventListeners();
  loadBotData();
}

// Setup event listeners
function setupBotEventListeners() {
  document.getElementById('bot-toggle-btn').addEventListener('click', toggleBotPanel);
  document.getElementById('close-bot').addEventListener('click', toggleBotPanel);
  
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'b') {
      e.preventDefault();
      toggleBotPanel();
    }
  });
  
  document.querySelectorAll('.bot-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const tabName = tab.dataset.tab;
      document.querySelectorAll('.bot-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.bot-tab-content').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`${tabName}-tab`).classList.add('active');
    });
  });
  
  document.querySelectorAll('.audience-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const tabName = tab.dataset.tab;
      document.querySelectorAll('.audience-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.audience-list').forEach(l => l.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`${tabName}-list`).classList.add('active');
    });
  });
  
  document.querySelectorAll('#settings-tab input, #settings-tab select, #settings-tab button').forEach(elem => {
    elem.addEventListener('change', saveSettings);
  });
  
  document.getElementById('add-template').addEventListener('click', showTemplateEditor);
  document.getElementById('save-template').addEventListener('click', saveTemplate);
  document.getElementById('cancel-template').addEventListener('click', hideTemplateEditor);
  
  document.getElementById('add-workflow').addEventListener('click', showWorkflowEditor);
  document.getElementById('save-workflow').addEventListener('click', saveWorkflow);
  document.getElementById('cancel-workflow').addEventListener('click', hideWorkflowEditor);
  
  document.getElementById('download-audience').addEventListener('click', downloadAudience);
  document.getElementById('save-audience').addEventListener('click', saveAudience);
  document.getElementById('sync-contacts').addEventListener('click', syncContacts);
  
  document.getElementById('quick-broadcast').addEventListener('click', quickBroadcast);
  document.getElementById('sync-now').addEventListener('click', syncContacts);
  
  document.getElementById('authenticate-glm').addEventListener('click', authenticateGLM);
  document.getElementById('action-type').addEventListener('change', updateActionDetails);
  document.getElementById('template-type').addEventListener('change', (e) => {
    document.getElementById('template-media').style.display = e.target.value === 'media' ? 'block' : 'none';
  });
}

// Toggle bot panel
function toggleBotPanel() {
  document.getElementById('bot-sidebar').classList.toggle('active');
}

// Load data
async function loadBotData() {
  const data = await chrome.storage.local.get(['settings', 'analytics', 'templates', 'workflows', 'audience']);
  loadSettings(data.settings || {});
  loadAnalytics(data.analytics || {});
  loadTemplates(data.templates || []);
  loadWorkflows(data.workflows || []);
  loadAudience(data.audience || {});
}

// Load settings
function loadSettings(settings) {
  document.getElementById('auto-save').checked = settings.autoSave || false;
  document.getElementById('auto-reply').checked = settings.autoReply || false;
  document.getElementById('smart-inbox').checked = settings.smartInbox || false;
  document.getElementById('blur-names').checked = settings.blurNames || false;
  document.getElementById('blur-photos').checked = settings.blurPhotos || false;
  document.getElementById('blur-chat').checked = settings.blurChat || false;
  document.getElementById('api-key').value = settings.apiKey || '';
  document.getElementById('webhook-url').value = settings.webhookUrl || 'https://open.bigmodel.cn/api/paas/v4/chat/completions';
  document.getElementById('max-tokens').value = settings.maxTokens || 800;
  document.getElementById('max-messages').value = settings.maxMessages || 10;
  document.getElementById('glm-model').value = settings.glmModel || 'glm-4.5';
  document.getElementById('addon-scheduler').checked = settings.addonScheduler || false;
  document.getElementById('addon-analytics').checked = settings.addonAnalytics || false;
  document.getElementById('addon-integrations').checked = settings.addonIntegrations || false;
  document.getElementById('last-synced').textContent = settings.lastSynced || 'Never';
}

// Save settings
async function saveSettings() {
  const settings = {
    autoSave: document.getElementById('auto-save').checked,
    autoReply: document.getElementById('auto-reply').checked,
    smartInbox: document.getElementById('smart-inbox').checked,
    blurNames: document.getElementById('blur-names').checked,
    blurPhotos: document.getElementById('blur-photos').checked,
    blurChat: document.getElementById('blur-chat').checked,
    apiKey: document.getElementById('api-key').value,
    webhookUrl: document.getElementById('webhook-url').value,
    maxTokens: parseInt(document.getElementById('max-tokens').value),
    maxMessages: parseInt(document.getElementById('max-messages').value),
    glmModel: document.getElementById('glm-model').value,
    addonScheduler: document.getElementById('addon-scheduler').checked,
    addonAnalytics: document.getElementById('addon-analytics').checked,
    addonIntegrations: document.getElementById('addon-integrations').checked,
    lastSynced: document.getElementById('last-synced').textContent
  };
  
  await chrome.storage.local.set({ settings });
  applyPrivacySettings({
    blurNames: settings.blurNames,
    blurPhotos: settings.blurPhotos,
    blurChat: settings.blurChat
  });
}

// Template functions
function showTemplateEditor() {
  document.getElementById('template-editor').style.display = 'block';
}

function hideTemplateEditor() {
  document.getElementById('template-editor').style.display = 'none';
}

async function saveTemplate() {
  const name = document.getElementById('template-name').value;
  const type = document.getElementById('template-type').value;
  const content = document.getElementById('template-content').value;
  
  if (!name || !content) {
    alert('Please fill in all required fields');
    return;
  }
  
  const templates = await chrome.storage.local.get('templates') || [];
  const newTemplate = {
    id: Date.now().toString(),
    name,
    type,
    content,
    createdAt: new Date().toISOString()
  };
  
  templates.push(newTemplate);
  await chrome.storage.local.set({ templates });
  loadTemplates(templates);
  hideTemplateEditor();
}

async function loadTemplates(templates) {
  const templateList = document.getElementById('template-list');
  templateList.innerHTML = '';
  
  templates.forEach(template => {
    const templateItem = document.createElement('div');
    templateItem.className = 'template-item';
    templateItem.innerHTML = `
      <div class="template-info">
        <h4>${template.name}</h4>
        <p>${template.type} - ${new Date(template.createdAt).toLocaleDateString()}</p>
      </div>
      <div class="template-actions">
        <button class="edit-template" data-id="${template.id}">Edit</button>
        <button class="delete-template" data-id="${template.id}">Delete</button>
      </div>
    `;
    templateList.appendChild(templateItem);
  });
  
  document.querySelectorAll('.edit-template').forEach(btn => {
    btn.addEventListener('click', () => editTemplate(btn.dataset.id));
  });
  
  document.querySelectorAll('.delete-template').forEach(btn => {
    btn.addEventListener('click', () => deleteTemplate(btn.dataset.id));
  });
}

// Workflow functions
function showWorkflowEditor() {
  document.getElementById('workflow-editor').style.display = 'block';
}

function hideWorkflowEditor() {
  document.getElementById('workflow-editor').style.display = 'none';
}

function updateActionDetails() {
  const actionType = document.getElementById('action-type').value;
  const actionDetails = document.getElementById('action-details');
  
  actionDetails.innerHTML = '';
  
  switch (actionType) {
    case 'reply':
      actionDetails.innerHTML = `
        <select id="reply-source">
          <option value="template">From Template</option>
          <option value="glm">From GLM-4.5</option>
          <option value="custom">Custom Message</option>
        </select>
        <div id="reply-options"></div>
      `;
      
      document.getElementById('reply-source').addEventListener('change', async (e) => {
        const replyOptions = document.getElementById('reply-options');
        
        if (e.target.value === 'template') {
          const templates = await chrome.storage.local.get('templates') || [];
          replyOptions.innerHTML = `
            <select id="template-select">
              ${templates.map(t => `<option value="${t.id}">${t.name}</option>`).join('')}
            </select>
          `;
        } else if (e.target.value === 'custom') {
          replyOptions.innerHTML = `
            <textarea id="custom-message" placeholder="Enter custom message"></textarea>
          `;
        }
      });
      break;
      
    case 'forward':
      actionDetails.innerHTML = `
        <input type="text" id="forward-to" placeholder="Enter contact or group name">
      `;
      break;
      
    case 'tag':
      actionDetails.innerHTML = `
        <input type="text" id="tag-name" placeholder="Enter tag name">
      `;
      break;
  }
}

async function saveWorkflow() {
  const conditionType = document.getElementById('condition-type').value;
  const conditionValue = document.getElementById('condition-value').value;
  const actionType = document.getElementById('action-type').value;
  
  if (!conditionValue) {
    alert('Please enter a condition value');
    return;
  }
  
  let actionDetails = {};
  
  switch (actionType) {
    case 'reply':
      const replySource = document.getElementById('reply-source')?.value;
      if (replySource === 'template') {
        actionDetails.templateId = document.getElementById('template-select')?.value;
      } else if (replySource === 'custom') {
        actionDetails.customMessage = document.getElementById('custom-message')?.value;
      }
      actionDetails.source = replySource;
      break;
      
    case 'forward':
      actionDetails.forwardTo = document.getElementById('forward-to')?.value;
      break;
      
    case 'tag':
      actionDetails.tagName = document.getElementById('tag-name')?.value;
      break;
  }
  
  const workflows = await chrome.storage.local.get('workflows') || [];
  const newWorkflow = {
    id: Date.now().toString(),
    condition: {
      type: conditionType,
      value: conditionValue
    },
    action: {
      type: actionType,
      ...actionDetails
    },
    createdAt: new Date().toISOString(),
    executions: 0
  };
  
  workflows.push(newWorkflow);
  await chrome.storage.local.set({ workflows });
  loadWorkflows(workflows);
  hideWorkflowEditor();
}

async function loadWorkflows(workflows) {
  const workflowList = document.getElementById('workflow-list');
  workflowList.innerHTML = '';
  
  workflows.forEach(workflow => {
    const workflowItem = document.createElement('div');
    workflowItem.className = 'workflow-item';
    workflowItem.innerHTML = `
      <div class="workflow-info">
        <h4>If ${workflow.condition.type} "${workflow.condition.value}"</h4>
        <p>Then ${workflow.action.type}</p>
        <p>Created: ${new Date(workflow.createdAt).toLocaleDateString()}</p>
      </div>
      <div class="workflow-actions">
        <button class="edit-workflow" data-id="${workflow.id}">Edit</button>
        <button class="delete-workflow" data-id="${workflow.id}">Delete</button>
      </div>
    `;
    workflowList.appendChild(workflowItem);
  });
  
  document.querySelectorAll('.edit-workflow').forEach(btn => {
    btn.addEventListener('click', () => editWorkflow(btn.dataset.id));
  });
  
  document.querySelectorAll('.delete-workflow').forEach(btn => {
    btn.addEventListener('click', () => deleteWorkflow(btn.dataset.id));
  });
}

// GLM Authentication
async function authenticateGLM() {
  const apiKey = document.getElementById('api-key').value;
  
  if (!apiKey) {
    alert('Please enter your GLM API key');
    return;
  }
  
  try {
    const response = await fetch('https://open.bigmodel.cn/api/paas/v4/models', {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });
    
    if (response.ok) {
      alert('GLM Authentication successful!');
      saveSettings();
    } else {
      alert('Authentication failed. Please check your API key.');
    }
  } catch (error) {
    alert('Error connecting to GLM API. Please try again.');
  }
}

// Message handling
function setupMessageObserver() {
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const messageElement = node.closest(SELECTORS.messageIn);
          if (messageElement) {
            handleNewMessage(messageElement);
          }
        }
      });
    });
  });
  
  const chatArea = document.querySelector(SELECTORS.activeChat);
  if (chatArea) {
    observer.observe(chatArea, {
      childList: true,
      subtree: true,
      attributes: false
    });
  }
}

async function handleNewMessage(messageElement) {
  const messageData = extractMessageData(messageElement);
  
  chrome.runtime.sendMessage({
    type: 'NEW_MESSAGE',
    data: messageData
  });
  
  const settings = await chrome.storage.local.get('settings') || {};
  if (settings.settings?.autoSave) {
    saveContactFromMessage(messageData);
  }
  
  checkWorkflows(messageData);
}

function extractMessageData(messageElement) {
  const textElement = messageElement.querySelector(SELECTORS.messageText);
  const nameElement = messageElement.closest('.message-chat')?.querySelector(SELECTORS.contactName);
  const chatTitle = document.querySelector(SELECTORS.chatTitle)?.getAttribute('title');
  
  return {
    id: Date.now().toString(),
    sender: nameElement?.getAttribute('title') || 'Unknown',
    text: textElement?.innerText || '',
    timestamp: messageElement.querySelector('.message-time')?.innerText || '',
    isGroup: !!document.querySelector(SELECTORS.groupParticipants),
    chatTitle: chatTitle || 'Unknown',
    isUnread: !!messageElement.querySelector(SELECTORS.unreadBadge)
  };
}

async function checkWorkflows(messageData) {
  const workflows = await chrome.storage.local.get('workflows') || [];
  
  for (const workflow of workflows.workflows || []) {
    if (matchCondition(workflow.condition, messageData)) {
      await executeWorkflow(workflow, messageData);
      break;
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
          await sendMessage(replyMessage, messageData.sender);
        }
        break;
        
      case 'save':
        await saveContactFromMessage(messageData);
        break;
    }
    
    workflow.executions = (workflow.executions || 0) + 1;
    
    const analytics = await chrome.storage.local.get('analytics') || {};
    analytics.workflowExecutions = (analytics.workflowExecutions || 0) + 1;
    await chrome.storage.local.set({ analytics });
    
    if (document.getElementById('bot-sidebar').classList.contains('active')) {
      loadAnalytics(analytics);
    }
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

async function sendMessage(message, contactName) {
  try {
    const chatItems = document.querySelectorAll('#pane-side .chat-title');
    let targetChat = null;
    
    chatItems.forEach(item => {
      const nameElement = item.querySelector('span[title]');
      if (nameElement && nameElement.getAttribute('title') === contactName) {
        targetChat = item.closest('.chat');
      }
    });
    
    if (!targetChat) {
      throw new Error('Contact not found');
    }
    
    targetChat.click();
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const inputBox = document.querySelector(SELECTORS.inputBox);
    const sendButton = document.querySelector(SELECTORS.sendButton);
    
    if (!inputBox || !sendButton) {
      throw new Error('Message elements not found');
    }
    
    inputBox.focus();
    inputBox.textContent = '';
    
    for (let i = 0; i < message.length; i++) {
      inputBox.textContent += message[i];
      inputBox.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 50));
    }
    
    sendButton.click();
    
    const analytics = await chrome.storage.local.get('analytics') || {};
    analytics.messagesSent = (analytics.messagesSent || 0) + 1;
    await chrome.storage.local.set({ analytics });
    
    return { success: true };
  } catch (error) {
    console.error('Error sending message:', error);
    return { success: false, error: error.message };
  }
}

// Other functions (syncContacts, downloadAudience, etc.) would be here
// For brevity, I've included only the core functions
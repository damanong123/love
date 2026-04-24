class OpinionboxModule {
    constructor() {
        this.opinions = [];
        this.currentEditId = null;
    }

    async init() {
        await db.init();
        await this.loadOpinions();
        this.bindEvents();
    }

    async loadOpinions() {
        try {
            this.opinions = await db.readAll('opinions');
            this.renderOpinions();
        } catch (error) {
            console.error('Failed to load opinions:', error);
        }
    }

    renderOpinions() {
        const listContainer = document.getElementById('opinionboxList');
        
        if (this.opinions.length === 0) {
            listContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📮</div>
                    <div class="empty-text">暂无留言</div>
                    <div class="empty-hint">点击上方按钮写下你的想法</div>
                </div>
            `;
            return;
        }

        const sortedOpinions = [...this.opinions].sort((a, b) => 
            new Date(b.createdAt) - new Date(a.createdAt)
        );

        listContainer.innerHTML = sortedOpinions.map(opinion => {
            const userGender = localStorage.getItem('userGender');
            const isOwnOpinion = opinion.user === userGender;
            const isAnonymous = opinion.anonymous;

            return `
                <div class="opinion-item ${isOwnOpinion ? 'opinion-own' : 'opinion-partner'}">
                    <div class="opinion-info">
                        <div class="opinion-title">
                            <span style="font-size: 1.2rem; margin-right: 8px;">📝</span>
                            ${this.escapeHtml(opinion.title)}
                            ${isAnonymous ? '<span style="font-size: 0.8rem; color: #95a5a6; margin-left: 10px;">(匿名)</span>' : 
                              (isOwnOpinion ? '<span style="font-size: 0.8rem; color: #1976d2; margin-left: 10px;">(我的留言)</span>' : 
                               '<span style="font-size: 0.8rem; color: #e74c3c; margin-left: 10px;">(对方的留言)</span>')}
                        </div>
                        <div class="opinion-date">
                            ${this.formatDate(opinion.date || opinion.createdAt)}
                            ${opinion.content ? `<br><br><div style="background: #f9f9f9; padding: 15px; border-radius: 8px; margin-top: 10px; white-space: pre-wrap;">${this.escapeHtml(opinion.content)}</div>` : ''}
                            ${opinion.category ? `<br><br>分类: ${this.getCategoryName(opinion.category)}` : ''}
                            ${opinion.mood ? `<br>心情: ${this.getMoodEmoji(opinion.mood)}` : ''}
                        </div>
                    </div>
                    <div class="opinion-actions">
                        ${!isOwnOpinion ? `
                            <button class="action-btn edit-btn" onclick="opinionboxModule.replyOpinion(${opinion.id})">💬 回复</button>
                        ` : ''}
                        ${isOwnOpinion ? `
                            <button class="action-btn edit-btn" onclick="opinionboxModule.editOpinion(${opinion.id})">编辑</button>
                            <button class="action-btn delete-btn" onclick="opinionboxModule.deleteOpinion(${opinion.id})">删除</button>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');
    }

    showAddModal() {
        this.currentEditId = null;
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const modalConfirm = document.getElementById('modalConfirm');

        modalTitle.textContent = '写留言';
        modalBody.innerHTML = this.getFormHtml();
        modalConfirm.onclick = () => this.saveOpinion();

        openModal();
    }

    async editOpinion(id) {
        const opinion = await db.read('opinions', id);
        if (!opinion) return;

        this.currentEditId = id;
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const modalConfirm = document.getElementById('modalConfirm');

        modalTitle.textContent = '编辑留言';
        modalBody.innerHTML = this.getFormHtml(opinion);
        modalConfirm.onclick = () => this.saveOpinion();

        openModal();
    }

    async replyOpinion(id) {
        const opinion = await db.read('opinions', id);
        if (!opinion) return;

        this.currentEditId = null;
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const modalConfirm = document.getElementById('modalConfirm');

        modalTitle.textContent = '回复留言';
        modalBody.innerHTML = this.getReplyFormHtml(opinion);
        modalConfirm.onclick = () => this.saveOpinion(true);

        openModal();
    }

    async saveOpinion(isReply = false) {
        const title = document.getElementById('opinionTitle')?.value.trim() || 
                      (document.getElementById('replyTitle')?.value.trim() || '回复');
        const content = document.getElementById('opinionContent')?.value.trim() ||
                       document.getElementById('replyContent')?.value.trim();
        const category = document.getElementById('opinionCategory')?.value || 'other';
        const mood = document.getElementById('opinionMood')?.value || 'neutral';
        const anonymous = document.getElementById('opinionAnonymous')?.checked || false;
        const replyTo = document.getElementById('replyToId')?.value || null;
        const userGender = localStorage.getItem('userGender');

        if (!content) {
            alert('请输入留言内容');
            return;
        }

        const opinionData = {
            title,
            content,
            category,
            mood,
            anonymous,
            user: userGender,
            date: new Date().toISOString().split('T')[0],
            isRead: false,
            replyTo: replyTo
        };

        try {
            if (this.currentEditId) {
                await db.update('opinions', this.currentEditId, opinionData);
            } else {
                await db.create('opinions', opinionData);
            }

            await this.loadOpinions();
            closeModal();
            alert(isReply ? '回复已发送！💬' : '留言已保存！📝');
        } catch (error) {
            console.error('Failed to save opinion:', error);
            alert('保存失败，请重试');
        }
    }

    async deleteOpinion(id) {
        if (!confirm('确定要删除这条留言吗？')) return;

        try {
            await db.delete('opinions', id);
            await this.loadOpinions();
        } catch (error) {
            console.error('Failed to delete opinion:', error);
            alert('删除失败，请重试');
        }
    }

    getFormHtml(opinion = null) {
        return `
            <div class="form-group">
                <label for="opinionTitle">留言标题</label>
                <input type="text" id="opinionTitle" placeholder="例如：想和你谈谈、建议、感谢等" 
                    value="${opinion ? this.escapeHtml(opinion.title) : ''}" required>
            </div>
            <div class="form-group">
                <label for="opinionContent">留言内容</label>
                <textarea id="opinionContent" placeholder="真诚地表达你的想法、感受、建议或感谢...（这是你们之间的私密空间）" 
                    rows="5" required>${opinion ? this.escapeHtml(opinion.content || '') : ''}</textarea>
            </div>
            <div class="form-group">
                <label for="opinionCategory">留言类型</label>
                <select id="opinionCategory">
                    <option value="suggestion" ${opinion && opinion.category === 'suggestion' ? 'selected' : ''}>💡 建议</option>
                    <option value="complaint" ${opinion && opinion.category === 'complaint' ? 'selected' : ''}>😤 吐槽</option>
                    <option value="thanks" ${opinion && opinion.category === 'thanks' ? 'selected' : ''}>🙏 感谢</option>
                    <option value="apology" ${opinion && opinion.category === 'apology' ? 'selected' : ''}>🙇 道歉</option>
                    <option value="feelings" ${opinion && opinion.category === 'feelings' ? 'selected' : ''}>💭 感受</option>
                    <option value="other" ${!opinion || opinion.category === 'other' ? 'selected' : ''}>📝 其他</option>
                </select>
            </div>
            <div class="form-group">
                <label for="opinionMood">当前心情</label>
                <select id="opinionMood">
                    <option value="happy" ${opinion && opinion.mood === 'happy' ? 'selected' : ''}>😊 开心</option>
                    <option value="neutral" ${!opinion || opinion.mood === 'neutral' ? 'selected' : ''}>😐 平静</option>
                    <option value="sad" ${opinion && opinion.mood === 'sad' ? 'selected' : ''}>😢 难过</option>
                    <option value="angry" ${opinion && opinion.mood === 'angry' ? 'selected' : ''}>😠 生气</option>
                    <option value="grateful" ${opinion && opinion.mood === 'grateful' ? 'selected' : ''}>🥰 感恩</option>
                </select>
            </div>
            <div class="form-group">
                <label style="display: flex; align-items: center; gap: 10px; cursor: pointer;">
                    <input type="checkbox" id="opinionAnonymous" ${opinion && opinion.anonymous ? 'checked' : ''}>
                    <span>匿名发送（对方看不到是谁发的）</span>
                </label>
            </div>
        `;
    }

    getReplyFormHtml(originalOpinion) {
        return `
            <div style="background: #f9f9f9; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
                <div style="font-weight: bold; margin-bottom: 10px;">回复的原留言：</div>
                <div style="color: #555;">${this.escapeHtml(originalOpinion.title)}</div>
                <div style="color: #777; font-size: 0.9rem; margin-top: 5px;">${this.escapeHtml(originalOpinion.content)}</div>
            </div>
            <input type="hidden" id="replyToId" value="${originalOpinion.id}">
            <div class="form-group">
                <label for="replyTitle">回复标题</label>
                <input type="text" id="replyTitle" placeholder="回复" value="回复">
            </div>
            <div class="form-group">
                <label for="replyContent">回复内容</label>
                <textarea id="replyContent" placeholder="真诚地回复对方的留言..." 
                    rows="5" required></textarea>
            </div>
        `;
    }

    getCategoryName(category) {
        const categories = {
            'suggestion': '💡 建议',
            'complaint': '😤 吐槽',
            'thanks': '🙏 感谢',
            'apology': '🙇 道歉',
            'feelings': '💭 感受',
            'other': '📝 其他'
        };
        return categories[category] || '📝 其他';
    }

    getMoodEmoji(mood) {
        const moods = {
            'happy': '😊 开心',
            'neutral': '😐 平静',
            'sad': '😢 难过',
            'angry': '😠 生气',
            'grateful': '🥰 感恩'
        };
        return moods[mood] || '😐 平静';
    }

    bindEvents() {
        const quickAction = document.querySelector('.quick-action-card[data-module="opinionbox"]');
        if (quickAction) {
            quickAction.addEventListener('click', () => {
                switchModule('opinionbox');
            });
        }
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
}

const opinionboxModule = new OpinionboxModule();

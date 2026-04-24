class AlarmModule {
    constructor() {
        this.alarms = [];
        this.currentEditId = null;
    }

    async init() {
        await db.init();
        await this.loadAlarms();
        this.bindEvents();
        this.checkAlarms();
    }

    async loadAlarms() {
        try {
            this.alarms = await db.readAll('alarms');
            this.renderAlarms();
        } catch (error) {
            console.error('Failed to load alarms:', error);
        }
    }

    renderAlarms() {
        const listContainer = document.getElementById('alarmList');
        
        if (this.alarms.length === 0) {
            listContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">⏰</div>
                    <div class="empty-text">暂无提醒</div>
                    <div class="empty-hint">点击上方按钮添加重要日期提醒</div>
                </div>
            `;
            return;
        }

        const sortedAlarms = [...this.alarms].sort((a, b) => 
            new Date(a.date) - new Date(b.date)
        );

        listContainer.innerHTML = sortedAlarms.map(alarm => {
            const daysLeft = this.getDaysLeft(alarm.date);
            const isSoon = daysLeft >= 0 && daysLeft <= 3;
            const isToday = daysLeft === 0;

            return `
                <div class="alarm-item ${isSoon ? 'alarm-soon' : ''}">
                    <div class="alarm-info">
                        <div class="alarm-title">${this.escapeHtml(alarm.title)}</div>
                        <div class="alarm-date">
                            ${this.formatDate(alarm.date)}
                            ${isToday ? '<span style="color: #e74c3c; font-weight: bold;"> (今天!)</span>' : 
                              isSoon ? `<span style="color: #f39c12; font-weight: bold;"> (还有${daysLeft}天)</span>` : 
                              `<span> (还有${daysLeft > 0 ? daysLeft : '已过'}天)</span>`}
                        </div>
                        <div class="alarm-date">
                            提醒对象: ${alarm.forUser === 'female' ? '她' : 
                                        alarm.forUser === 'male' ? '他' : '双方'}
                            ${alarm.notes ? `<br>备注: ${this.escapeHtml(alarm.notes)}` : ''}
                        </div>
                    </div>
                    <div class="alarm-actions">
                        <button class="action-btn edit-btn" onclick="alarmModule.editAlarm(${alarm.id})">编辑</button>
                        <button class="action-btn delete-btn" onclick="alarmModule.deleteAlarm(${alarm.id})">删除</button>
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

        modalTitle.textContent = '新增提醒';
        modalBody.innerHTML = this.getFormHtml();
        modalConfirm.onclick = () => this.saveAlarm();

        openModal();
    }

    async editAlarm(id) {
        const alarm = await db.read('alarms', id);
        if (!alarm) return;

        this.currentEditId = id;
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const modalConfirm = document.getElementById('modalConfirm');

        modalTitle.textContent = '编辑提醒';
        modalBody.innerHTML = this.getFormHtml(alarm);
        modalConfirm.onclick = () => this.saveAlarm();

        openModal();
    }

    async saveAlarm() {
        const title = document.getElementById('alarmTitle').value.trim();
        const date = document.getElementById('alarmDate').value;
        const forUser = document.getElementById('alarmForUser').value;
        const notes = document.getElementById('alarmNotes').value.trim();
        const repeatType = document.getElementById('alarmRepeat').value;

        if (!title) {
            alert('请输入提醒标题');
            return;
        }

        if (!date) {
            alert('请选择日期');
            return;
        }

        const alarmData = {
            title,
            date,
            forUser,
            notes,
            repeatType,
            active: true
        };

        try {
            if (this.currentEditId) {
                await db.update('alarms', this.currentEditId, alarmData);
            } else {
                await db.create('alarms', alarmData);
            }

            await this.loadAlarms();
            closeModal();
        } catch (error) {
            console.error('Failed to save alarm:', error);
            alert('保存失败，请重试');
        }
    }

    async deleteAlarm(id) {
        if (!confirm('确定要删除这条提醒吗？')) return;

        try {
            await db.delete('alarms', id);
            await this.loadAlarms();
        } catch (error) {
            console.error('Failed to delete alarm:', error);
            alert('删除失败，请重试');
        }
    }

    getFormHtml(alarm = null) {
        const today = new Date().toISOString().split('T')[0];
        const userGender = localStorage.getItem('userGender');
        const defaultForUser = userGender === 'female' ? 'male' : 'female';

        return `
            <div class="form-group">
                <label for="alarmTitle">提醒标题</label>
                <input type="text" id="alarmTitle" placeholder="例如：姨妈期提醒、纪念日等" 
                    value="${alarm ? this.escapeHtml(alarm.title) : ''}" required>
            </div>
            <div class="form-group">
                <label for="alarmDate">日期</label>
                <input type="date" id="alarmDate" 
                    value="${alarm ? alarm.date : today}" required>
            </div>
            <div class="form-group">
                <label for="alarmForUser">提醒对象</label>
                <select id="alarmForUser" required>
                    <option value="both" ${alarm && alarm.forUser === 'both' ? 'selected' : ''}>双方</option>
                    <option value="female" ${alarm && alarm.forUser === 'female' ? 'selected' : (defaultForUser === 'female' && !alarm ? 'selected' : '')}>她</option>
                    <option value="male" ${alarm && alarm.forUser === 'male' ? 'selected' : (defaultForUser === 'male' && !alarm ? 'selected' : '')}>他</option>
                </select>
            </div>
            <div class="form-group">
                <label for="alarmRepeat">重复周期</label>
                <select id="alarmRepeat">
                    <option value="none" ${!alarm || alarm.repeatType === 'none' ? 'selected' : ''}>不重复</option>
                    <option value="yearly" ${alarm && alarm.repeatType === 'yearly' ? 'selected' : ''}>每年</option>
                    <option value="monthly" ${alarm && alarm.repeatType === 'monthly' ? 'selected' : ''}>每月</option>
                </select>
            </div>
            <div class="form-group">
                <label for="alarmNotes">备注（可选）</label>
                <textarea id="alarmNotes" placeholder="添加备注信息...">${alarm ? this.escapeHtml(alarm.notes || '') : ''}</textarea>
            </div>
        `;
    }

    bindEvents() {
        const quickAction = document.querySelector('.quick-action-card[data-module="alarm"]');
        if (quickAction) {
            quickAction.addEventListener('click', () => {
                switchModule('alarm');
            });
        }
    }

    checkAlarms() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        this.alarms.forEach(alarm => {
            const alarmDate = new Date(alarm.date);
            alarmDate.setHours(0, 0, 0, 0);

            const daysLeft = this.getDaysLeft(alarm.date);

            if (daysLeft >= 0 && daysLeft <= 3 && alarm.active) {
                const userGender = localStorage.getItem('userGender');
                const isForUser = alarm.forUser === 'both' || alarm.forUser === userGender;

                if (isForUser) {
                    console.log(`提醒: ${alarm.title} 将于 ${daysLeft}天后到达`);
                }
            }
        });
    }

    getDaysLeft(dateString) {
        if (!dateString) return -1;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const targetDate = new Date(dateString);
        targetDate.setHours(0, 0, 0, 0);
        
        const diffTime = targetDate - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        return diffDays;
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
            weekday: 'long'
        });
    }
}

const alarmModule = new AlarmModule();

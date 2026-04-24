class WalletModule {
    constructor() {
        this.transactions = [];
        this.currentEditId = null;
    }

    async init() {
        await db.init();
        await this.loadTransactions();
        this.bindEvents();
    }

    async loadTransactions() {
        try {
            this.transactions = await db.readAll('transactions');
            this.renderTransactions();
            this.updateSummary();
        } catch (error) {
            console.error('Failed to load transactions:', error);
        }
    }

    renderTransactions() {
        const listContainer = document.getElementById('walletList');
        
        if (this.transactions.length === 0) {
            listContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">💰</div>
                    <div class="empty-text">暂无资金记录</div>
                    <div class="empty-hint">点击上方按钮添加第一条记录</div>
                </div>
            `;
            return;
        }

        const sortedTransactions = [...this.transactions].sort((a, b) => 
            new Date(b.date) - new Date(a.date)
        );

        listContainer.innerHTML = sortedTransactions.map(transaction => `
            <div class="transaction-item">
                <div class="transaction-info">
                    <div class="transaction-description">${this.escapeHtml(transaction.description)}</div>
                    <div class="transaction-date">
                        ${this.formatDate(transaction.date)} | ${transaction.type === 'income' ? '收入' : '支出'}
                        ${transaction.user ? `| ${transaction.user === 'female' ? '她' : '他'}添加` : ''}
                    </div>
                </div>
                <div class="transaction-amount ${transaction.type}">
                    ${transaction.type === 'income' ? '+' : '-'}¥${this.formatAmount(transaction.amount)}
                </div>
                <div class="transaction-actions">
                    <button class="action-btn edit-btn" onclick="walletModule.editTransaction(${transaction.id})">编辑</button>
                    <button class="action-btn delete-btn" onclick="walletModule.deleteTransaction(${transaction.id})">删除</button>
                </div>
            </div>
        `).join('');
    }

    updateSummary() {
        let totalIncome = 0;
        let totalExpense = 0;

        this.transactions.forEach(transaction => {
            if (transaction.type === 'income') {
                totalIncome += transaction.amount;
            } else {
                totalExpense += transaction.amount;
            }
        });

        const balance = totalIncome - totalExpense;

        document.getElementById('totalIncome').textContent = `¥${this.formatAmount(totalIncome)}`;
        document.getElementById('totalExpense').textContent = `¥${this.formatAmount(totalExpense)}`;
        document.getElementById('totalBalance').textContent = `¥${this.formatAmount(balance)}`;
    }

    showAddModal() {
        this.currentEditId = null;
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const modalConfirm = document.getElementById('modalConfirm');

        modalTitle.textContent = '新增资金记录';
        modalBody.innerHTML = this.getFormHtml();
        modalConfirm.onclick = () => this.saveTransaction();

        openModal();
    }

    async editTransaction(id) {
        const transaction = await db.read('transactions', id);
        if (!transaction) return;

        this.currentEditId = id;
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const modalConfirm = document.getElementById('modalConfirm');

        modalTitle.textContent = '编辑资金记录';
        modalBody.innerHTML = this.getFormHtml(transaction);
        modalConfirm.onclick = () => this.saveTransaction();

        openModal();
    }

    async saveTransaction() {
        const description = document.getElementById('transactionDescription').value.trim();
        const amount = parseFloat(document.getElementById('transactionAmount').value);
        const type = document.getElementById('transactionType').value;
        const date = document.getElementById('transactionDate').value;
        const userGender = localStorage.getItem('userGender');

        if (!description) {
            alert('请输入描述');
            return;
        }

        if (isNaN(amount) || amount <= 0) {
            alert('请输入有效金额');
            return;
        }

        if (!date) {
            alert('请选择日期');
            return;
        }

        const transactionData = {
            description,
            amount,
            type,
            date,
            user: userGender
        };

        try {
            if (this.currentEditId) {
                await db.update('transactions', this.currentEditId, transactionData);
            } else {
                await db.create('transactions', transactionData);
            }

            await this.loadTransactions();
            closeModal();
        } catch (error) {
            console.error('Failed to save transaction:', error);
            alert('保存失败，请重试');
        }
    }

    async deleteTransaction(id) {
        if (!confirm('确定要删除这条记录吗？')) return;

        try {
            await db.delete('transactions', id);
            await this.loadTransactions();
        } catch (error) {
            console.error('Failed to delete transaction:', error);
            alert('删除失败，请重试');
        }
    }

    getFormHtml(transaction = null) {
        const today = new Date().toISOString().split('T')[0];
        return `
            <div class="form-group">
                <label for="transactionDescription">描述</label>
                <input type="text" id="transactionDescription" placeholder="请输入描述" 
                    value="${transaction ? this.escapeHtml(transaction.description) : ''}" required>
            </div>
            <div class="form-group">
                <label for="transactionAmount">金额</label>
                <input type="number" id="transactionAmount" placeholder="请输入金额" step="0.01" min="0.01"
                    value="${transaction ? transaction.amount : ''}" required>
            </div>
            <div class="form-group">
                <label for="transactionType">类型</label>
                <select id="transactionType" required>
                    <option value="income" ${transaction && transaction.type === 'income' ? 'selected' : ''}>收入</option>
                    <option value="expense" ${transaction && transaction.type === 'expense' ? 'selected' : ''}>支出</option>
                </select>
            </div>
            <div class="form-group">
                <label for="transactionDate">日期</label>
                <input type="date" id="transactionDate" 
                    value="${transaction ? transaction.date : today}" required>
            </div>
        `;
    }

    bindEvents() {
        const quickAction = document.querySelector('.quick-action-card[data-module="wallet"]');
        if (quickAction) {
            quickAction.addEventListener('click', () => {
                switchModule('wallet');
            });
        }
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    formatAmount(amount) {
        return parseFloat(amount).toFixed(2);
    }

    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }
}

const walletModule = new WalletModule();

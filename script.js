document.addEventListener('DOMContentLoaded', () => {
    const dataGrid = document.getElementById('data-grid');
    const addRowBtn = document.getElementById('add-row-btn');
    const downloadBtn = document.getElementById('download-btn');
    const toastContainer = document.getElementById('toast-container');

    // Add initial row
    addRow();

    // Event Listeners
    addRowBtn.addEventListener('click', addRow);
    downloadBtn.addEventListener('click', generateAndDownloadCSV);
    
    // Delegate paste event on the data grid
    dataGrid.addEventListener('paste', handlePaste);

    function createRow(name = '', phone = '', label = '') {
        const row = document.createElement('div');
        row.className = 'grid-row';
        
        row.innerHTML = `
            <input type="text" class="input-name" placeholder="홍길동" value="${name}">
            <input type="text" class="input-phone" placeholder="010-0000-0000" value="${phone}">
            <input type="text" class="input-label" placeholder="친구, 가족, 직장" value="${label}">
            <button class="btn-icon remove-row-btn" title="행 삭제">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
            </button>
        `;

        const removeBtn = row.querySelector('.remove-row-btn');
        removeBtn.addEventListener('click', () => {
            if (dataGrid.children.length > 1) {
                row.remove();
            } else {
                showToast('최소 1개의 행이 필요합니다.', 'error');
            }
        });

        // Add keyboard navigation
        const inputs = row.querySelectorAll('input');
        inputs.forEach(input => {
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && input.classList.contains('input-label')) {
                    const currentRowIndex = Array.from(dataGrid.children).indexOf(row);
                    if (currentRowIndex === dataGrid.children.length - 1) {
                        addRow();
                        dataGrid.lastElementChild.querySelector('.input-name').focus();
                    }
                }
            });
        });

        return row;
    }

    function addRow() {
        const row = createRow();
        dataGrid.appendChild(row);
        // Scroll to bottom
        dataGrid.scrollTop = dataGrid.scrollHeight;
    }

    function handlePaste(e) {
        // Find the input element that triggered the paste
        const target = e.target;
        if (target.tagName !== 'INPUT') return;

        // Prevent default paste behavior
        e.preventDefault();

        // Get pasted data via clipboard API
        let paste = (e.clipboardData || window.clipboardData).getData('text');
        
        // Remove trailing newlines
        paste = paste.trimEnd();
        
        if (!paste) return;

        // Split data into rows and columns
        const rows = paste.split(/\r\n|\n|\r/);
        
        // Find which row we are pasting into
        const currentRow = target.closest('.grid-row');
        const rowIndex = Array.from(dataGrid.children).indexOf(currentRow);
        
        // Find which column we are pasting into (0: name, 1: phone, 2: label)
        const inputs = Array.from(currentRow.querySelectorAll('input'));
        const colIndex = inputs.indexOf(target);

        let rowAdded = 0;

        rows.forEach((rowData, i) => {
            const cols = rowData.split('\t');
            
            // Current target row to fill
            let targetGridRow = dataGrid.children[rowIndex + i];
            
            // If we run out of rows, add a new one
            if (!targetGridRow) {
                targetGridRow = createRow();
                dataGrid.appendChild(targetGridRow);
                rowAdded++;
            }

            const targetInputs = targetGridRow.querySelectorAll('input');
            
            // Fill columns starting from the colIndex
            cols.forEach((colData, j) => {
                if (colIndex + j < targetInputs.length) {
                    targetInputs[colIndex + j].value = colData.trim();
                }
            });
        });

        showToast(`${rows.length}행의 데이터가 붙여넣기 되었습니다.`);
    }

    function generateAndDownloadCSV() {
        // Collect data
        const rows = Array.from(dataGrid.children);
        let validDataCount = 0;
        
        // Google Contacts CSV Headers
        const headers = ['Name', 'Phone 1 - Type', 'Phone 1 - Value', 'Group Membership'];
        let csvContent = headers.join(',') + '\n';

        rows.forEach(row => {
            const name = row.querySelector('.input-name').value.trim();
            const phone = row.querySelector('.input-phone').value.trim();
            const label = row.querySelector('.input-label').value.trim();

            if (name || phone || label) {
                validDataCount++;
                
                // Escape quotes
                const escapeCSV = (str) => `"${str.replace(/"/g, '""')}"`;
                
                const csvRow = [
                    escapeCSV(name),
                    'Mobile', // Default to Mobile for Phone 1 - Type
                    escapeCSV(phone),
                    escapeCSV(label)
                ];
                
                csvContent += csvRow.join(',') + '\n';
            }
        });

        if (validDataCount === 0) {
            showToast('입력된 데이터가 없습니다.', 'error');
            return;
        }

        // Add BOM for Excel compatibility with UTF-8
        const bom = new Uint8Array([0xEF, 0xBB, 0xBF]);
        const blob = new Blob([bom, csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.setAttribute('href', url);
        
        // Generate filename with date
        const date = new Date();
        const dateStr = `${date.getFullYear()}${(date.getMonth()+1).toString().padStart(2, '0')}${date.getDate().toString().padStart(2, '0')}`;
        link.setAttribute('download', `google_contacts_${dateStr}.csv`);
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showToast(`${validDataCount}개의 연락처 CSV 다운로드 완료`);
    }

    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = 'toast';
        
        const icon = type === 'success' 
            ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #10b981"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>'
            : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #ef4444"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>';
            
        toast.innerHTML = `
            ${icon}
            <span>${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'fadeOut 0.3s ease-out forwards';
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 3000);
    }
});

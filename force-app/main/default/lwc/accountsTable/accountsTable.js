import { LightningElement, api, wire } from 'lwc';
import { refreshApex } from '@salesforce/apex';
import getAccountsByLevel from '@salesforce/apex/accountLevelController.getAccountsByLevel';

const COLUMNS = [
    { label: 'Nombre de Cuenta', fieldName: 'Name', type: 'text', sortable: true },
    { label: 'Número de Teléfono', fieldName: 'Phone', type: 'phone' },
    { label: 'Modificado Por', fieldName: 'lastModifiedByName', type: 'text' },
    { label: 'Propietario', fieldName: 'ownerName', type: 'text' },
    {
        label: 'Fecha de Modificación',
        fieldName: 'lastModifiedDate',
        type: 'date',
        sortable: true,
        typeAttributes: { year: 'numeric', month: 'numeric', day: 'numeric' }
    },
    // { label: 'Nivel', fieldName: 'Level__c', type: 'text' }
];

const FILTER_DEBOUNCE_DELAY = 300;
const PAGE_SIZE = 10;

// const MOCK_ACCOUNTS = [
//     { Id: '1', Name: 'Acme Corp',   Phone: '+54 351 111-1111', lastModifiedByName: 'Ana López',   Level__c: 'Level 1' },
//     { Id: '2', Name: 'Globex',      Phone: '+54 351 222-2222', lastModifiedByName: 'Juan Pérez',  Level__c: 'Level 1' },
//     { Id: '3', Name: 'Soylent',     Phone: '+54 351 555-5555', lastModifiedByName: 'Juan Pérez',  Level__c: 'Level 1' },
//     { Id: '4', Name: 'Initech',     Phone: '+54 351 333-3333', lastModifiedByName: 'Ana López',   Level__c: 'Level 2' },
//     { Id: '5', Name: 'Umbrella Co', Phone: '+54 351 444-4444', lastModifiedByName: 'Marta Díaz',  Level__c: 'Level 2' }
// ];

export default class AccountsTable extends LightningElement {
    @api level;               
    @api disabled = false;    

    columns = COLUMNS;
    selectedRows = [];
    wiredResult;
    accounts = [];

    nameFilter = '';
    phoneFilter = '';
    _debouncedNameFilter = '';
    _debouncedPhoneFilter = '';
    _nameFilterTimeout;
    _phoneFilterTimeout;

    sortedBy = 'Name';
    sortedDirection = 'asc';

    currentPage = 1;

    _ownerFilter = '';

    
    @api
    get ownerFilter() {
        return this._ownerFilter;
    }
    set ownerFilter(value) {
        this._ownerFilter = value;
        this.currentPage = 1;
    }

    // get accounts() {
    //     return MOCK_ACCOUNTS.filter(row => row.Level__c === this.level);

    // }
    @wire(getAccountsByLevel, { level: '$level' })
    wiredAccounts(result) {
        this.wiredResult = result;       
        if (result.data) {
            this.accounts = result.data.map(acc => ({
                Id: acc.Id,
                Name: acc.Name,
                Phone: acc.Phone,
                Level__c: acc.Level__c,
                lastModifiedByName: acc.LastModifiedBy ? acc.LastModifiedBy.Name : '',
                lastModifiedDate: acc.LastModifiedDate,
                ownerName: acc.Owner ? acc.Owner.Name : ''
            }));
            this.currentPage = 1;
        } else if (result.error) {
            console.error('Error al traer cuentas:', result.error);
        }
    }

    

    handleRowSelection(event) {
        this.selectedRows = event.detail.selectedRows;
    }

    @api getSelectedAccounts() {
        return this.selectedRows;
    }

    get filteredAccounts() {
        const name = this._debouncedNameFilter.trim().toLowerCase();
        const phone = this._debouncedPhoneFilter.trim().toLowerCase();
        const owner = (this._ownerFilter || '').trim().toLowerCase();

        return this.accounts.filter(acc => {
            const matchesName = !name || (acc.Name || '').toLowerCase().includes(name);
            const matchesPhone = !phone || (acc.Phone || '').toLowerCase().includes(phone);
            const matchesOwner = !owner || (acc.ownerName || '').toLowerCase().includes(owner);
            return matchesName && matchesPhone && matchesOwner;
        });
    }

    get filteredAndSortedAccounts() {
        const { sortedBy, sortedDirection } = this;
        const reverse = sortedDirection === 'asc' ? 1 : -1;

        return [...this.filteredAccounts].sort((a, b) => {
            let aVal = a[sortedBy];
            let bVal = b[sortedBy];
            aVal = aVal === undefined || aVal === null ? '' : aVal;
            bVal = bVal === undefined || bVal === null ? '' : bVal;
            if (typeof aVal === 'string') aVal = aVal.toLowerCase();
            if (typeof bVal === 'string') bVal = bVal.toLowerCase();
            return aVal > bVal ? reverse : aVal < bVal ? -reverse : 0;
        });
    }

    handleSort(event) {
        this.sortedBy = event.detail.fieldName;
        this.sortedDirection = event.detail.sortDirection;
        this.currentPage = 1;
    }

    handleNameFilterChange(event) {
        this.nameFilter = event.target.value;
        this.debounce(() => {
            this._debouncedNameFilter = this.nameFilter;
            this.currentPage = 1;
        }, '_nameFilterTimeout');
    }

    handlePhoneFilterChange(event) {
        this.phoneFilter = event.target.value;
        this.debounce(() => {
            this._debouncedPhoneFilter = this.phoneFilter;
            this.currentPage = 1;
        }, '_phoneFilterTimeout');
    }

    get totalPages() {
        return Math.max(1, Math.ceil(this.filteredAndSortedAccounts.length / PAGE_SIZE));
    }

    get pagedAccounts() {
        const start = (this.currentPage - 1) * PAGE_SIZE;
        return this.filteredAndSortedAccounts.slice(start, start + PAGE_SIZE);
    }

    get isFirstPage() {
        return this.currentPage <= 1;
    }

    get isLastPage() {
        return this.currentPage >= this.totalPages;
    }

    get paginationSummary() {
        return `Página ${this.currentPage} de ${this.totalPages}`;
    }

    handlePreviousPage() {
        if (!this.isFirstPage) {
            this.currentPage -= 1;
        }
    }

    handleNextPage() {
        if (!this.isLastPage) {
            this.currentPage += 1;
        }
    }

    get tableWrapperClass() {
        return this.disabled ? 'slds-is-relative nesp-table-disabled' : 'slds-is-relative';
    }

    get previousDisabled() {
        return this.isFirstPage || this.disabled;
    }

    get nextDisabled() {
        return this.isLastPage || this.disabled;
    }

    debounce(fn, timeoutProp) {
        clearTimeout(this[timeoutProp]);
        // eslint-disable-next-line @lwc/lwc/no-async-operation
        this[timeoutProp] = setTimeout(fn, FILTER_DEBOUNCE_DELAY);
    }

    disconnectedCallback() {
        clearTimeout(this._nameFilterTimeout);
        clearTimeout(this._phoneFilterTimeout);
    }

    @api refresh() {
        return refreshApex(this.wiredResult);
    }


    get cardTitle() {
        return `Cuentas — ${this.level}`;
    }

    

    
}
import { LightningElement } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import updateAccountLevels from '@salesforce/apex/AccountLevelController.updateAccountLevels';

const FILTER_DEBOUNCE_DELAY = 300;

export default class AccountLevelExplorer extends LightningElement {
    showModal = false;
    isUpdating = false;
    accountsToUpdate = [];

    ownerFilter = '';
    debouncedOwnerFilter = '';
    _ownerFilterTimeout;

    handleClick() {
        
        const tables = this.template.querySelectorAll('c-accounts-table');
        let selected = [];
        tables.forEach(table => {
            selected = selected.concat(table.getSelectedAccounts());
        });

        if (selected.length === 0) {
            this.showToast('Nada seleccionado', 'Por favor, seleccioná al menos una cuenta.', 'warning');
            return;
        }

        this.accountsToUpdate = selected;
        this.showModal = true;   
    }

    handleCancel() {
        this.showModal = false;
    }

    async handleConfirm() {
        this.isUpdating = true;
        try {
            const ids = this.accountsToUpdate.map(acc => acc.Id);
            const result = await updateAccountLevels({ accountIds: ids });

            if (result.successes.length > 0) {
                this.showToast('Actualización completa', `${result.successes.length} cuenta(s) actualizada(s).`, 'success');
            }
            if (result.errors.length > 0) {
                this.showToast('Algunas cuentas fueron omitidas', result.errors.join(' | '), 'error');
            }

             await this.refreshTables();
        } catch (error) {
            const msg = error.body ? error.body.message : error.message;
            this.showToast('Error', msg, 'error');
        } finally {
            this.isUpdating = false;
            this.showModal = false;
        }
    }

    showToast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }

    handleOwnerFilterChange(event) {
        this.ownerFilter = event.target.value;
        clearTimeout(this._ownerFilterTimeout);
        // eslint-disable-next-line @lwc/lwc/no-async-operation
        this._ownerFilterTimeout = setTimeout(() => {
            this.debouncedOwnerFilter = this.ownerFilter;
        }, FILTER_DEBOUNCE_DELAY);
    }

    disconnectedCallback() {
        clearTimeout(this._ownerFilterTimeout);
    }

    refreshTables() {
    const tables = this.template.querySelectorAll('c-accounts-table');
    const promises = [];
    tables.forEach(table => promises.push(table.refresh()));
    return Promise.all(promises);
}
}
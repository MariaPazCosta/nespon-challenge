
public with sharing class AccountLevelController {

    @AuraEnabled(cacheable=true)
    public static List<Account> getAccountsByLevel(String level) {
        return [
            SELECT Id, Name, Phone, LastModifiedDate, LastModifiedBy.Name, Owner.Name, Level__c
            FROM Account
            WHERE Level__c = :level
            ORDER BY Name ASC
        ];
    }

    @AuraEnabled
    public static UpdateResult updateAccountLevels(List<Id> accountIds) {
    UpdateResult result = new UpdateResult();

    
         Map<Id, Account> accountsById = new Map<Id, Account>([
            SELECT Id, Name, Type, Level__c
            FROM Account
            WHERE Id IN :accountIds
        ]);

    
        Set<Id> withClosedWon = new Set<Id>();
        for (Opportunity opp : [
            SELECT AccountId FROM Opportunity
            WHERE AccountId IN :accountIds AND StageName = 'Closed Won'
        ]) {
            withClosedWon.add(opp.AccountId);
        }

        List<Account> toUpdate = new List<Account>();

        for (Account acc : accountsById.values()) {

            // Regla 1: si tiene una oportunidad Closed Won, no se toca
            if (withClosedWon.contains(acc.Id)) {
                result.errors.add(acc.Name + ': tiene una oportunidad en etapa Closed Won.');
                continue;
            }

            // Regla 2: no bajar de Level 2 → Level 1 si Type = 'Customer - Direct'
            Boolean isDowngrade = (acc.Level__c == 'Level 2');
            if (isDowngrade && acc.Type == 'Customer - Direct') {
                result.errors.add(acc.Name + ': no se puede bajar de nivel a una cuenta Customer - Direct.');
                continue;
            }

            // Si pasó las validaciones, invertimos el nivel
            acc.Level__c = (acc.Level__c == 'Level 1') ? 'Level 2' : 'Level 1';
            toUpdate.add(acc);
            result.successes.add(acc.Name);
        }

    
        if (!toUpdate.isEmpty()) {
            update toUpdate;
        }

        return result;
    }


public class UpdateResult {
    @AuraEnabled public List<String> successes = new List<String>();
    @AuraEnabled public List<String> errors    = new List<String>();
}


}
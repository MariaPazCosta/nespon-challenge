List<Account> nuevas = new List<Account>();

// 10 cuentas para Level 1
for (Integer i = 1; i <= 10; i++) {
    nuevas.add(new Account(
        Name     = 'Nivel 1 - Empresa ' + i,
        Phone    = '+54 351 100-' + (1000 + i),
        Level__c = 'Level 1',
        Type     = 'Prospect'
    ));
}

// 10 cuentas para Level 2
for (Integer i = 1; i <= 10; i++) {
    nuevas.add(new Account(
        Name     = 'Nivel 2 - Empresa ' + i,
        Phone    = '+54 351 200-' + (2000 + i),
        Level__c = 'Level 2',
        Type     = 'Prospect'
    ));
}

insert nuevas;
System.debug('Insertadas: ' + nuevas.size());

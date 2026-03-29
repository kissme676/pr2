import inquirer from 'inquirer';
import * as readline from 'readline';

type CarStatus = 'новая' | 'б/у';

interface IAuto {
  id: number;
  brand: string;
  modelName: string;
  prodYear: number;
  state: CarStatus;
  cost: number;
}

class AutoManager {
  private storage: IAuto[] = [];
  private idGen: number = 1;

  public insert(brand: string, modelName: string, prodYear: number, state: CarStatus, cost: number): IAuto {
    const entry: IAuto = {
      id: this.idGen++,
      brand,
      modelName,
      prodYear,
      state,
      cost
    };
    this.storage.push(entry);
    return entry;
  }

  public getList(): IAuto[] {
    return this.storage;
  }

  public findById(id: number): IAuto | undefined {
    return this.storage.find(item => item.id === id);
  }

  public update(id: number, fields: Partial<Omit<IAuto, 'id'>>): IAuto | undefined {
    const target = this.storage.find(item => item.id === id);
    if (!target) return undefined;

    Object.assign(target, fields);
    return target;
  }

  public drop(id: number): boolean {
    const initialLen = this.storage.length;
    this.storage = this.storage.filter(item => item.id !== id);
    return this.storage.length !== initialLen;
  }
}

const manager = new AutoManager();

const terminal = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const getLine = (msg: string): Promise<string> => {
  return new Promise(res => terminal.question(msg, res));
};

async function appLoop(): Promise<void> {
  console.log('\n~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~');
  console.log('  MANAGEMENT SYSTEM v2.0');
  console.log('~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~');
  console.log('[1] Регистрация авто');
  console.log('[2] Вывод реестра');
  console.log('[3] Поиск по номеру');
  console.log('[4] Корректировка');
  console.log('[5] Удаление');
  console.log('[0] Завершить');
  console.log('~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~\n');

  const action = await getLine('-> Выберите опцию: ');

  switch (action.trim()) {
    case '1':
      await runAddProcedure();
      break;
    case '2':
      await displayCatalog();
      break;
    case '3':
      await runSearch();
      break;
    case '4':
      await runEditor();
      break;
    case '5':
      await runRemover();
      break;
    case '0':
      console.log('\nВыход из приложения...');
      terminal.close();
      process.exit(0);
    default:
      console.log('\nКоманда не распознана!\n');
      await appLoop();
  }
}

async function runAddProcedure(): Promise<void> {
  console.log('\n--- Добавление позиции ---\n');

  const brand = await getLine('Производитель: ');
  const modelName = await getLine('Модель: ');
  const yearRaw = await getLine('Год: ');
  
  const prodYear = parseInt(yearRaw);
  if (isNaN(prodYear) || prodYear < 1900) {
    console.log('Ошибка данных.');
    return appLoop();
  }

  let state: any = '';
  while (!['новая', 'б/у'].includes(state)) {
    state = (await getLine('Состояние (новая/б/у): ')).trim().toLowerCase();
  }

  const priceRaw = await getLine('Цена: ');
  const cost = parseFloat(priceRaw);

  const res = manager.insert(brand, modelName, prodYear, state, cost);
  console.log(`\nГотово. Объекту присвоен ID: ${res.id}\n`);

  await appLoop();
}

async function displayCatalog(): Promise<void> {
  const data = manager.getList();

  if (data.length === 0) {
    console.log('\nБаза пуста.\n');
  } else {
    console.log('\nСПИСОК ДОСТУПНЫХ АВТО:');
    for (const car of data) {
      console.log(`ID: ${car.id} | ${car.brand} ${car.modelName} | ${car.prodYear}г. | ${car.state} | ${car.cost} руб.`);
    }
  }

  await appLoop();
}

async function runSearch(): Promise<void> {
  const id = parseInt(await getLine('\nВведите ID для поиска: '));
  const obj = manager.findById(id);

  if (!obj) {
    console.log('Ничего не найдено.');
  } else {
    console.log('Найдено:', obj);
  }

  await appLoop();
}

async function runEditor(): Promise<void> {
  const id = parseInt(await getLine('\nID для правки: '));
  const target = manager.findById(id);

  if (!target) {
    console.log('Объект не найден.');
    return appLoop();
  }

  const b = await getLine(`Марка [${target.brand}]: `);
  const m = await getLine(`Модель [${target.modelName}]: `);
  const y = await getLine(`Год [${target.prodYear}]: `);
  const p = await getLine(`Цена [${target.cost}]: `);

  manager.update(id, {
    brand: b || target.brand,
    modelName: m || target.modelName,
    prodYear: y ? parseInt(y) : target.prodYear,
    cost: p ? parseFloat(p) : target.cost
  });

  console.log('Запись обновлена.');
  await appLoop();
}

async function runRemover(): Promise<void> {
  const id = parseInt(await getLine('\nУдалить ID: '));
  
  if (manager.drop(id)) {
    console.log('Успешно удалено.');
  } else {
    console.log('Ошибка: ID не существует.');
  }

  await appLoop();
}

console.log('Инициализация...');
appLoop();

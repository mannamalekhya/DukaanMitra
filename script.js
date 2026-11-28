
/* =================================================
   DUKAANMITRA - SMART VOICE SHOP ASSISTANT
   Sales | Expenses | Customer Credit | Inventory
   Business Reports | Recent Transactions
================================================= */

/* 1. DEFAULT DATA */

const defaultData = {
  sales: 3000,
  expenses: 800,

  credits: [
    { name: "Ramesh", amount: 500 }
  ],

  inventory: [
    { name: "Rice bags", quantity: 15 },
    { name: "Cooking oil", quantity: 20 },
    { name: "Sugar packets", quantity: 30 }
  ],

  transactions: [
    { name: "Grocery sales", type: "sale", amount: 3000 },
    { name: "Transportation", type: "expense", amount: 800 },
    { name: "Ramesh - Customer Credit", type: "credit", amount: 500 }
  ]
};

/* 2. LOAD AND SAVE DATA */

function loadData() {
  try {
    const saved = localStorage.getItem("dukaanMitraData");

    if (!saved) {
      return JSON.parse(JSON.stringify(defaultData));
    }

    const data = JSON.parse(saved);

    return {
      ...JSON.parse(JSON.stringify(defaultData)),
      ...data,
      credits: Array.isArray(data.credits) ? data.credits : [],
      inventory: Array.isArray(data.inventory) ? data.inventory : [],
      transactions: Array.isArray(data.transactions)
        ? data.transactions
        : []
    };

  } catch (error) {
    console.error("Data loading error:", error);
    return JSON.parse(JSON.stringify(defaultData));
  }
}

let shopData = loadData();

function saveData() {
  try {
    localStorage.setItem(
      "dukaanMitraData",
      JSON.stringify(shopData)
    );
  } catch (error) {
    console.error("Data saving error:", error);
    alert("Unable to save your shop data.");
  }
}

/* 3. COMMON HELPERS */

function money(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(amount);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function totalCredit() {
  return shopData.credits.reduce(
    (sum, customer) => sum + Number(customer.amount || 0),
    0
  );
}

function totalStock() {
  return shopData.inventory.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  );
}

function updateDate() {
  const element = document.getElementById("todayDate");

  if (element) {
    element.textContent = new Date().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }
}

function normaliseCommand(command) {
  return String(command || "")
    .toLowerCase()
    .replace(/[.,!?]/g, " ")
    .replace(/\budhar\b/g, "customer credit")
    .replace(/\budhhaar\b/g, "customer credit")
    .replace(/\s+/g, " ")
    .trim();
}

/* 4. SPEAK AND DISPLAY ANSWERS */

function speak(message) {
  if (!("speechSynthesis" in window)) {
    console.log(message);
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(message);
  utterance.lang = "en-IN";
  utterance.rate = 0.95;
  utterance.pitch = 1;

  window.speechSynthesis.speak(utterance);
}

function answer(message) {
  const element = document.getElementById("summaryText");

  if (element) {
    element.textContent = message;
  }

  speak(message);
}

function askForDetails(message) {
  answer(message);
}

/* 5. DASHBOARD DISPLAY */

function renderDashboard() {
  const salesElement = document.getElementById("salesTotal");
  const expenseElement = document.getElementById("expenseTotal");
  const creditElement = document.getElementById("creditTotal");
  const stockElement = document.getElementById("stockTotal");

  if (salesElement) salesElement.textContent = money(shopData.sales);
  if (expenseElement) expenseElement.textContent = money(shopData.expenses);
  if (creditElement) creditElement.textContent = money(totalCredit());
  if (stockElement) stockElement.textContent = totalStock();

  renderTransactions();
  renderInventory();
}

function renderTransactions() {
  const list = document.getElementById("transactionList");
  if (!list) return;

  list.innerHTML = "";

  shopData.transactions.slice().reverse().forEach(transaction => {
    const item = document.createElement("li");

    item.innerHTML = `
      <span>${escapeHTML(transaction.name)}</span>
      <strong>${money(Number(transaction.amount) || 0)}</strong>
    `;

    list.appendChild(item);
  });
}

/* 5A. RECENT TRANSACTIONS */

function showRecentTransactions() {
  const recentTransactions = shopData.transactions.slice(-5).reverse();

  if (recentTransactions.length === 0) {
    answer("You do not have any recorded transactions yet.");
    return;
  }

  const details = recentTransactions.map((transaction, index) => {
    const type =
      transaction.type === "sale" ? "Sale" :
      transaction.type === "expense" ? "Expense" :
      transaction.type === "credit" ? "Customer Credit" :
      "Transaction";

    const name = transaction.name || type;
    const amount = money(Number(transaction.amount) || 0);

    return `${index + 1}. ${type}: ${name}, ${amount}`;
  });

  answer(
    "Here are your " + recentTransactions.length +
    " most recent transactions. " + details.join(". ")
  );
}

function renderInventory() {
  const list = document.getElementById("inventoryList");
  if (!list) return;

  list.innerHTML = "";

  shopData.inventory.forEach(product => {
    const item = document.createElement("li");

    item.innerHTML = `
      <span>${escapeHTML(product.name)}</span>
      <strong>${Number(product.quantity)} available</strong>
    `;

    list.appendChild(item);
  });
}

/* 6. SALES AND EXPENSES */

function addTransaction(name, type, amount) {
  if (!Number.isFinite(amount) || amount <= 0) {
    return false;
  }

  if (type === "sale") {
    shopData.sales += amount;
  } else if (type === "expense") {
    shopData.expenses += amount;
  } else {
    return false;
  }

  shopData.transactions.push({
    name,
    type,
    amount,
    date: new Date().toISOString()
  });

  saveData();
  renderDashboard();

  return true;
}

/* 7. CUSTOMER CREDIT */

function addCredit(name, amount) {
  if (!name || !Number.isFinite(amount) || amount <= 0) {
    return false;
  }

  const existingCustomer = shopData.credits.find(
    customer =>
      customer.name.toLowerCase() === name.toLowerCase()
  );

  if (existingCustomer) {
    existingCustomer.amount += amount;
  } else {
    shopData.credits.push({ name, amount });
  }

  shopData.transactions.push({
    name: name + " - Customer Credit",
    type: "credit",
    amount,
    date: new Date().toISOString()
  });

  saveData();
  renderDashboard();

  return true;
}

/* 8. INVENTORY MANAGEMENT */

function changeStock(productName, quantity, action) {
  const product = shopData.inventory.find(
    item => item.name.toLowerCase() === productName.toLowerCase()
  );

  if (!product || !Number.isFinite(quantity) || quantity <= 0) {
    return false;
  }

  if (action === "add") {
    product.quantity += quantity;
  } else if (action === "remove") {
    if (product.quantity < quantity) {
      return false;
    }

    product.quantity -= quantity;
  } else {
    return false;
  }

  saveData();
  renderDashboard();

  return true;
}

/* 9. BUSINESS REPORTS */

function showSummary() {
  const profit = shopData.sales - shopData.expenses;

  answer(
    "Here is your business summary. " +
    "Total recorded sales: " + money(shopData.sales) + ". " +
    "Total recorded expenses: " + money(shopData.expenses) + ". " +
    "Pending Customer Credit: " + money(totalCredit()) + ". " +
    "Sales after recorded expenses: " + money(profit) + "."
  );
}

function showProfit() {
  const profit = shopData.sales - shopData.expenses;

  if (profit > 0) {
    answer(
      "Your sales after recorded expenses are " +
      money(profit) +
      ". This does not include other costs that have not been recorded."
    );
  } else if (profit < 0) {
    answer(
      "Your recorded expenses exceed your sales by " +
      money(Math.abs(profit)) + "."
    );
  } else {
    answer("Your recorded sales and expenses are equal.");
  }
}

/* 10. NUMBER WORDS AND QUANTITY EXTRACTION */

const numberWords = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20
};

function extractQuantity(text) {
  const digitMatch = text.match(/\b(\d+)\b/);

  if (digitMatch) {
    const quantity = Number(digitMatch[1]);
    return quantity > 0 ? quantity : null;
  }

  const words = text.split(/\s+/);

  for (const word of words) {
    if (Object.prototype.hasOwnProperty.call(numberWords, word)) {
      const quantity = numberWords[word];
      return quantity > 0 ? quantity : null;
    }
  }

  return null;
}

function extractAmount(text) {
  const digitMatch = text.match(
    /(?:₹|rs\.?\s*)([\d,]+(?:\.\d+)?)|([\d,]+(?:\.\d+)?)\s*(?:rupees?|rs\.?)/i
  );

  if (!digitMatch) return null;

  const amount = Number(
    (digitMatch[1] || digitMatch[2]).replace(/,/g, "")
  );

  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

/* 11. PRODUCT RECOGNITION */

function findProduct(text) {
  const command = normaliseCommand(text);

  const aliases = {
    "rice bags": ["rice", "rice bag", "rice bags", "biyyam"],
    "cooking oil": ["cooking oil", "oil", "edible oil"],
    "sugar packets": ["sugar", "sugar packet", "sugar packets"]
  };

  let bestProduct = null;
  let bestScore = 0;

  for (const product of shopData.inventory) {
    const productName = product.name.toLowerCase();

    const productAliases = [
      productName,
      ...(aliases[productName] || [])
    ];

    for (const alias of productAliases) {
      const escapedAlias = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = new RegExp(
        "(^|\\s)" + escapedAlias + "(\\s|$)",
        "i"
      );

      if (pattern.test(command)) {
        const score = alias.split(/\s+/).length * 10 + alias.length;

        if (score > bestScore) {
          bestScore = score;
          bestProduct = product;
        }
      }
    }
  }

  return bestProduct;
}

/* 12. INVENTORY ANSWERS */

function answerInventoryQuestion() {
  if (shopData.inventory.length === 0) {
    answer("Your inventory is empty. Please add some products.");
    return;
  }

  const details = shopData.inventory.map(product =>
    product.name + ": " + product.quantity + " available"
  ).join(". ");

  answer("Here are all the products in your inventory. " + details);
}

function answerProductStock(product) {
  answer(
    "You have " + product.quantity +
    " " + product.name + " available."
  );
}

/* 13. CUSTOMER CREDIT ANSWERS */

function answerCreditQuestion() {
  if (shopData.credits.length === 0) {
    answer("There are no pending customer payments.");
    return;
  }

  const details = shopData.credits.map(customer =>
    customer.name + " owes " + money(customer.amount)
  ).join(". ");

  answer(
    "Your total pending customer credit is " +
    money(totalCredit()) + ". " + details
  );
}

function answerCustomerCredit(customerName) {
  const customer = shopData.credits.find(
    person =>
      person.name.toLowerCase() === customerName.toLowerCase()
  );

  if (!customer) {
    answer("I could not find a pending payment for " + customerName + ".");
    return;
  }

  answer(customer.name + " owes you " + money(customer.amount) + ".");
}

function extractCustomerName(command) {
  const patterns = [
    /\b([a-z]+)\s+(?:bought|purchased|took)\b/i,
    /\b([a-z]+)\s+owes\b/i,
    /\b(?:for|to)\s+([a-z]+)\b/i
  ];

  const excludedWords = [
    "me", "you", "my", "the", "shop", "credit",
    "customer credit", "payment", "money", "stock", "me"
  ];

  for (const pattern of patterns) {
    const match = command.match(pattern);

    if (match && !excludedWords.includes(match[1].toLowerCase())) {
      return match[1].charAt(0).toUpperCase() +
        match[1].slice(1).toLowerCase();
    }
  }

  return null;
}

/* 14. COMMAND INTENT HELPERS */

function hasAny(text, words) {
  return words.some(word =>
    new RegExp("\\b" + word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i")
      .test(text)
  );
}

function isInventoryQuestion(text) {
  return hasAny(text, [
    "inventory", "items", "products", "stock",
    "available", "show", "list"
  ]) && !hasAny(text, [
    "add", "remove", "reduce", "decrease",
    "increase", "restock", "subtract"
  ]);
}

/* 15. MAIN VOICE COMMAND ENGINE */

function processCommand(command) {
  const text = normaliseCommand(command);

  console.log("Recognised command:", command);
  console.log("Normalised command:", text);

  if (!text) {
    answer("I did not hear anything. Please try again.");
    return;
  }

  /* RECENT TRANSACTIONS QUESTION */

  const asksForRecentTransactions =
    /\b(recent|latest|last|newest)\b/i.test(text) &&
    /\b(transactions?|records?|activities|history)\b/i.test(text);

  if (asksForRecentTransactions) {
    showRecentTransactions();
    return;
  }

  const amount = extractAmount(text);
  const quantity = extractQuantity(text);
  const product = findProduct(text);

  /* A. CUSTOMER CREDIT TRANSACTION */

  const isCreditTransaction =
    hasAny(text, ["customer credit", "credit", "owes me"]) &&
    !hasAny(text, ["how much", "show", "list", "who", "total"]);

  if (amount && isCreditTransaction) {
    const customerName = extractCustomerName(text);

    if (!customerName) {
      askForDetails(
        "Whose pending payment should I record? Please tell me the customer's name."
      );
      return;
    }

    const confirmed = window.confirm(
      "Confirm customer credit?\n\n" +
      "Customer: " + customerName + "\n" +
      "Amount: " + money(amount)
    );

    if (confirmed) {
      addCredit(customerName, amount);
      answer(
        "Customer Credit of " + money(amount) +
        " recorded for " + customerName + "."
      );
    } else {
      answer("Transaction cancelled.");
    }

    return;
  }

  /* B. EXPENSE TRANSACTION */

  if (
    amount &&
    hasAny(text, [
      "expense", "expenses", "spent", "spending",
      "paid", "payment", "electricity", "transport"
    ]) &&
    !hasAny(text, ["how much", "show", "total", "what are"])
  ) {
    const confirmed = window.confirm(
      "Confirm expense of " + money(amount) + "?"
    );

    if (confirmed) {
      addTransaction("Voice expense", "expense", amount);
      answer("Expense of " + money(amount) + " recorded successfully.");
    } else {
      answer("Expense cancelled.");
    }

    return;
  }

  /* C. SALE TRANSACTION */

  if (
    amount &&
    hasAny(text, ["sold", "sale", "sales", "earned", "selling", "revenue"]) &&
    !hasAny(text, ["how much", "show", "total", "what are"])
  ) {
    const confirmed = window.confirm(
      "Confirm sale of " + money(amount) + "?"
    );

    if (confirmed) {
      addTransaction("Voice sale", "sale", amount);
      answer("Sale of " + money(amount) + " recorded successfully.");
    } else {
      answer("Sale cancelled.");
    }

    return;
  }

  /* D. REPORT AND SUMMARY */

  if (hasAny(text, [
    "summary", "report", "business performance",
    "business overview", "daily report"
  ])) {
    showSummary();
    return;
  }

  /* E. PROFIT */

  if (hasAny(text, [
    "profit", "profits", "earning", "earnings",
    "amount left", "money left"
  ])) {
    showProfit();
    return;
  }

  /* F. INVENTORY CHANGE: ADD OR REMOVE */

  const addAction = hasAny(text, [
    "add", "increase", "restock", "put", "insert"
  ]);

  const removeAction = hasAny(text, [
    "remove", "reduce", "decrease", "subtract", "take"
  ]);

  if (addAction || removeAction) {
    const action = addAction && removeAction
      ? null
      : addAction ? "add" : "remove";

    if (!action) {
      askForDetails("Do you want me to add the items or remove them?");
      return;
    }

    if (!product) {
      askForDetails(
        "Which product should I " + action + "? Please say rice, cooking oil or sugar."
      );
      return;
    }

    if (!quantity) {
      askForDetails(
        "How many " + product.name + " should I " + action + "?"
      );
      return;
    }

    if (action === "remove" && product.quantity < quantity) {
      answer(
        "You only have " + product.quantity + " " +
        product.name + ". I cannot remove " + quantity + "."
      );
      return;
    }

    const confirmed = window.confirm(
      (action === "add" ? "Add " : "Remove ") +
      quantity + " " + product.name + "?"
    );

    if (!confirmed) {
      answer("Stock update cancelled.");
      return;
    }

    const success = changeStock(product.name, quantity, action);

    if (!success) {
      answer("I could not update the stock. Please try again.");
      return;
    }

    answer(
      quantity + " " + product.name +
      (action === "add" ? " added." : " removed.") +
      " New quantity: " + product.quantity + "."
    );

    return;
  }

  /* G. INVENTORY LIST */

  if (
    hasAny(text, [
      "inventory", "stock", "products", "items",
      "available", "show", "list"
    ]) &&
    !product
  ) {
    answerInventoryQuestion();
    return;
  }

  /* H. CUSTOMER-SPECIFIC CREDIT QUESTION */

  const customerInQuestion = shopData.credits.find(customer =>
    text.includes(customer.name.toLowerCase())
  );

  if (
    customerInQuestion &&
    hasAny(text, ["owe", "owes", "pending", "credit", "customer credit", "balance", "amount"])
  ) {
    answerCustomerCredit(customerInQuestion.name);
    return;
  }

  /* I. TOTAL CUSTOMER CREDIT QUESTION */

  if (hasAny(text, [
    "customer credit", "credit", "pending payment",
    "pending payments", "pending amount",
    "owe", "owes", "collect"
  ])) {
    answerCreditQuestion();
    return;
  }

  /* J. SALES QUESTION */

  if (hasAny(text, [
    "sales", "revenue", "turnover",
    "how much did i sell", "total sold"
  ])) {
    answer("Your recorded sales are " + money(shopData.sales) + ".");
    return;
  }

  /* K. EXPENSE QUESTION */

  if (hasAny(text, [
    "expense", "expenses", "spending", "spent", "outgoing"
  ])) {
    answer("Your recorded expenses are " + money(shopData.expenses) + ".");
    return;
  }

  /* L. SPECIFIC PRODUCT STOCK QUESTION */

  if (product) {
    answerProductStock(product);
    return;
  }

  /* M. UNKNOWN COMMAND */

  answer(
    "Sorry, I could not understand that request. " +
    "You can ask about sales, expenses, pending customer credit, inventory or profit."
  );
}

/* 16. QUICK ACTION BUTTONS */

function setupQuickActions() {
  const saleButton = document.getElementById("saleButton");
  const expenseButton = document.getElementById("expenseButton");
  const creditButton = document.getElementById("creditButton");
  const summaryButton = document.getElementById("summaryButton");

  if (saleButton) {
    saleButton.addEventListener("click", () => {
      const input = prompt("Enter sale amount:");
      if (input === null || !input.trim()) return;

      const amount = Number(input.replace(/,/g, ""));

      if (addTransaction("Manual sale", "sale", amount)) {
        answer("Sale of " + money(amount) + " recorded.");
      } else {
        alert("Please enter a valid positive amount.");
      }
    });
  }

  if (expenseButton) {
    expenseButton.addEventListener("click", () => {
      const input = prompt("Enter expense amount:");
      if (input === null || !input.trim()) return;

      const amount = Number(input.replace(/,/g, ""));

      if (addTransaction("Manual expense", "expense", amount)) {
        answer("Expense of " + money(amount) + " recorded.");
      } else {
        alert("Please enter a valid positive amount.");
      }
    });
  }

  if (creditButton) {
    creditButton.addEventListener("click", () => {
      const name = prompt("Enter customer name:");
      if (!name || !name.trim()) return;

      const input = prompt("Enter pending payment amount:");
      if (input === null || !input.trim()) return;

      const amount = Number(input.replace(/,/g, ""));

      if (addCredit(name.trim(), amount)) {
        answer("Customer Credit recorded for " + name + ".");
      } else {
        alert("Please enter a valid positive amount.");
      }
    });
  }

  if (summaryButton) {
    summaryButton.addEventListener("click", showSummary);
  }
}

/* 17. MICROPHONE AND SPEECH RECOGNITION */

let recognition = null;
let isListening = false;

function setVoiceStatus(message) {
  const element = document.getElementById("voiceStatus");

  if (element) {
    element.textContent = message;
  }
}

function setupVoiceRecognition() {
  const micButton = document.getElementById("micButton");

  if (!micButton) return;

  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    setVoiceStatus("Voice recognition is not supported in this browser.");
    micButton.disabled = true;
    return;
  }

  recognition = new SpeechRecognition();

  recognition.lang = "en-IN";
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  recognition.onstart = () => {
    isListening = true;
    micButton.classList.add("listening");

    setVoiceStatus("Listening... Speak now.");

    const recognizedText = document.getElementById("recognizedText");

    if (recognizedText) {
      recognizedText.textContent = "Listening for your command...";
    }
  };

  recognition.onresult = event => {
    let finalText = "";
    let interimText = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const transcript = result[0].transcript;

      if (result.isFinal) {
        finalText += transcript;
      } else {
        interimText += transcript;
      }
    }

    const recognizedText = document.getElementById("recognizedText");

    if (recognizedText) {
      recognizedText.textContent =
        finalText || interimText || "Listening...";
    }

    if (finalText.trim()) {
      processCommand(finalText);
    }
  };

  recognition.onerror = event => {
    const errors = {
      "not-allowed": "Please allow microphone access in Chrome.",
      "no-speech": "No speech detected. Please try again.",
      "audio-capture": "No microphone found. Check your microphone.",
      "network": "Speech recognition network error. Check your internet.",
      "service-not-allowed": "Speech recognition service is blocked."
    };

    setVoiceStatus(
      errors[event.error] || "Microphone error: " + event.error
    );
  };

  recognition.onend = () => {
    isListening = false;
    micButton.classList.remove("listening");

    if (document.getElementById("voiceStatus")?.textContent.includes("Listening")) {
      setVoiceStatus("Tap the microphone to speak.");
    }
  };

  micButton.addEventListener("click", () => {
    if (isListening) {
      recognition.stop();
      return;
    }

    try {
      setVoiceStatus("Starting microphone...");
      recognition.start();
    } catch (error) {
      console.error(error);
      setVoiceStatus("Please wait a moment and try again.");
    }
  });
}

/* 18. START APPLICATION */

document.addEventListener("DOMContentLoaded", () => {
  updateDate();
  renderDashboard();
  setupVoiceRecognition();
  setupQuickActions();

  setVoiceStatus("Tap the microphone to speak.");

  console.log("DukaanMitra smart voice assistant is ready.");
});
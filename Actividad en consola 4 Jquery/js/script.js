$(document).ready(function () {

  /* =========================================================
     UTILIDADES DE STORAGE
     - users: lista de usuarios registrados
     - currentUser: email del usuario logueado
     - contacts_<email>: agenda personalizada del usuario (emails + alias opcional)
  ========================================================= */

  function getUsers() {
    return JSON.parse(localStorage.getItem("users")) || [];
  }

  function saveUsers(users) {
    localStorage.setItem("users", JSON.stringify(users));
  }

  function getCurrentUserEmail() {
    return localStorage.getItem("currentUser");
  }

  function setCurrentUserEmail(email) {
    localStorage.setItem("currentUser", email);
  }

  function clearCurrentUser() {
    localStorage.removeItem("currentUser");
  }

  function getUserByEmail(email) {
    return getUsers().find(u => u.email === email) || null;
  }

  function updateUser(updatedUser) {
    const users = getUsers().map(u => (u.email === updatedUser.email ? updatedUser : u));
    saveUsers(users);
  }

  function getCurrentUser() {
    const email = getCurrentUserEmail();
    if (!email) return null;
    return getUserByEmail(email);
  }

  /* =========================================================
     ALERTAS BOOTSTRAP (consigna)
  ========================================================= */

  function showAlert(message, type = "danger") {
    $("#alert-container").html(`
      <div class="alert alert-${type}" role="alert">
        ${message}
      </div>
    `);
  }

  /* =========================================================
     REDIRECCIÓN CON LEYENDA (consigna)
  ========================================================= */

  function redirectWithMessage(url, label) {
    $("#redirect-msg").text(`Redirigiendo a ${label}...`);
    setTimeout(() => window.location.href = url, 1000);
  }

  /* =========================================================
     INICIALIZACIÓN MÍNIMA
     - Si no hay usuarios, creamos 2 para poder transferir de inmediato.
     - Esto evita "agenda vacía" en corrección / demo.
  ========================================================= */

  (function seedUsersIfEmpty() {
    const users = getUsers();
    if (users.length === 0) {
      users.push(
        { name: "Admin", email: "admin@mail.com", password: "12345", balance: 0, transactions: [] },
        { name: "Maria", email: "maria@mail.com", password: "12345", balance: 0, transactions: [] }
      );
      saveUsers(users);
    }
  })();

  /* =========================================================
     LOGIN (login.html)
     - jQuery selectors: $('#email').val(), $('#password').val()
     - submit con jQuery
  ========================================================= */

  $("#loginForm").submit(function (e) {
    e.preventDefault();

    const email = $("#email").val().trim();
    const password = $("#password").val();

    const user = getUserByEmail(email);

    if (!user || user.password !== password) {
      showAlert("Usuario o contraseña inválidos.");
      return;
    }

    setCurrentUserEmail(email);
    showAlert("Ingreso exitoso. Redirigiendo al menú...", "success");

    setTimeout(() => window.location.href = "menu.html", 800);
  });

  /* =========================================================
     REGISTRO (register.html)
     - crea usuarios reales
     - base para agenda/transferencias
  ========================================================= */

  $("#registerForm").submit(function (e) {
    e.preventDefault();

    const name = $("#name").val().trim();
    const email = $("#regEmail").val().trim();
    const pass1 = $("#regPassword").val();
    const pass2 = $("#regPassword2").val();

    if (!name || !email || !pass1 || !pass2) {
      showAlert("Completa todos los campos.");
      return;
    }

    if (pass1 !== pass2) {
      showAlert("Las contraseñas no coinciden.");
      return;
    }

    const users = getUsers();

    if (users.some(u => u.email === email)) {
      showAlert("Ese email ya está registrado.");
      return;
    }

    users.push({
      name,
      email,
      password: pass1,
      balance: 0,           // el dinero “nace” desde depósitos
      transactions: []
    });

    saveUsers(users);

    showAlert("Usuario creado con éxito. Redirigiendo al login...", "success");
    setTimeout(() => window.location.href = "login.html", 1000);
  });

  /* =========================================================
     MENÚ (menu.html)
     - muestra saldo actual
     - botones con leyenda “redirigiendo...”
  ========================================================= */

  if ($("#balance").length) {
    const user = getCurrentUser();
    if (!user) {
      window.location.href = "login.html";
      return;
    }

    $("#welcome").text(`Hola, ${user.name}`);
    $("#balance").text(`Saldo disponible: $${Number(user.balance).toFixed(2)}`);

    $("#btnDeposit").click(() => redirectWithMessage("deposit.html", "depósito"));
    $("#btnSendMoney").click(() => redirectWithMessage("sendmoney.html", "enviar dinero"));
    $("#btnTransactions").click(() => redirectWithMessage("transactions.html", "últimos movimientos"));

    $("#btnLogout").click(function () {
      clearCurrentUser();
      window.location.href = "login.html";
    });
  }

  /* =========================================================
     DEPÓSITO (deposit.html)
     - muestra saldo actual al cargar (consigna)
     - agrega leyenda con monto depositado (consigna)
     - alerta Bootstrap de éxito (consigna)
     - redirige al menú tras 2s (consigna)
  ========================================================= */

  if ($("#depositForm").length) {
    const user = getCurrentUser();
    if (!user) {
      window.location.href = "login.html";
      return;
    }

    $("#currentBalance").text(`Saldo actual: $${Number(user.balance).toFixed(2)}`);

    $("#depositForm").submit(function (e) {
      e.preventDefault();

      const amount = Number($("#amount").val());

      if (!amount || amount <= 0) {
        showAlert("Monto inválido. Ingresa un número positivo.");
        return;
      }

      // 1) Actualizar saldo
      user.balance = Number(user.balance) + amount;

      // 2) Registrar transacción
      user.transactions.push({
        type: "DEPOSIT",
        amount: amount,
        date: new Date().toLocaleString("es-ES"),
        description: "Depósito"
      });

      updateUser(user);

      // 3) UI: alerta + leyenda
      showAlert(`Depósito exitoso: $${amount.toFixed(2)}`, "success");
      $("#deposit-legend").text(`Monto depositado: $${amount.toFixed(2)}`);

      // 4) Redirigir al menú tras 2 segundos
      setTimeout(() => window.location.href = "menu.html", 2000);
    });
  }

  /* =========================================================
     AGENDA (sendmoney.html)
     - Fuente principal: usuarios registrados (excepto el actual)
     - Se puede "guardar" contacto en agenda personal (opcional)
       para cumplir "agregar contactos" sin complejidad bancaria.
  ========================================================= */

  function getPersonalContactsKey(userEmail) {
    return `contacts_${userEmail}`;
  }

  function getPersonalContacts(userEmail) {
    return JSON.parse(localStorage.getItem(getPersonalContactsKey(userEmail))) || [];
  }

  function savePersonalContacts(userEmail, contacts) {
    localStorage.setItem(getPersonalContactsKey(userEmail), JSON.stringify(contacts));
  }

  /* =========================================================
     ENVIAR DINERO (sendmoney.html)
     - mostrar/ocultar formulario agregar contacto (consigna)
     - validar agregar contacto (email existe como usuario)
     - búsqueda en agenda (consigna)
     - botón enviar solo si hay contacto seleccionado (consigna)
     - confirmación visual (consigna)
  ========================================================= */

  if ($("#contactList").length) {
    const sender = getCurrentUser();
    if (!sender) {
      window.location.href = "login.html";
      return;
    }

    let selectedRecipientEmail = null;

    function buildAgendaList() {
      // 1) Usuarios disponibles para transferir
      const users = getUsers().filter(u => u.email !== sender.email);

      // 2) Agenda personal (alias opcional)
      const personal = getPersonalContacts(sender.email);

      // 3) Unificar por email (alias si existe)
      const map = new Map();
      users.forEach(u => map.set(u.email, { email: u.email, name: u.name, alias: "" }));
      personal.forEach(c => {
        if (map.has(c.email)) {
          const base = map.get(c.email);
          base.alias = c.alias || base.alias;
          map.set(c.email, base);
        }
      });

      return Array.from(map.values());
    }

    function renderAgenda(list) {
      $("#contactList").empty();

      if (list.length === 0) {
        $("#contactList").append(`<li class="list-group-item text-muted">No hay contactos disponibles.</li>`);
        return;
      }

      list.forEach(c => {
        const subtitle = c.alias ? `Alias: ${c.alias}` : c.email;

        $("#contactList").append(`
          <li class="list-group-item contact" data-email="${c.email}">
            <strong>${c.name}</strong><br>
            <small>${subtitle}</small>
          </li>
        `);
      });
    }

    // Render inicial
    let agenda = buildAgendaList();
    renderAgenda(agenda);

    // Selección de contacto (habilita botón enviar)
    $(document).on("click", ".contact", function () {
      $(".contact").removeClass("active");
      $(this).addClass("active");

      selectedRecipientEmail = $(this).data("email");
      $("#sendBtn").show();
      $("#send-confirmation").text("");
      $("#alert-container").empty();
    });

    // Búsqueda (filtra lista)
    $("#search").on("input", function () {
      const term = $(this).val().toLowerCase().trim();

      agenda = buildAgendaList();
      const filtered = agenda.filter(c =>
        c.name.toLowerCase().includes(term) ||
        c.email.toLowerCase().includes(term) ||
        (c.alias || "").toLowerCase().includes(term)
      );

      renderAgenda(filtered);

      // Al filtrar, forzamos reselección
      selectedRecipientEmail = null;
      $("#sendBtn").hide();
    });

    // Mostrar/ocultar box "Agregar contacto"
    $("#toggleAddContact").click(function () {
      $("#addContactBox").toggle();
    });

    $("#cancelAddContact").click(function () {
      $("#addContactBox").hide();
      $("#addContactForm")[0].reset();
    });

    // Agregar contacto (validar que exista como usuario)
    $("#addContactForm").submit(function (e) {
      e.preventDefault();

      const email = $("#contactEmail").val().trim();
      const alias = $("#contactAlias").val().trim();

      if (!email) {
        showAlert("Debes ingresar un email.");
        return;
      }

      if (email === sender.email) {
        showAlert("No puedes agregarte a ti mismo.");
        return;
      }

      const existsUser = getUserByEmail(email);
      if (!existsUser) {
        showAlert("Ese email no existe como usuario registrado. Primero crea el usuario en Registro.");
        return;
      }

      const personal = getPersonalContacts(sender.email);

      if (personal.some(c => c.email === email)) {
        showAlert("Ese contacto ya está agregado.", "warning");
        return;
      }

      personal.push({ email, alias });
      savePersonalContacts(sender.email, personal);

      showAlert("Contacto agregado con éxito.", "success");
      $("#addContactBox").hide();
      $("#addContactForm")[0].reset();

      // Refrescar agenda
      agenda = buildAgendaList();
      renderAgenda(agenda);
    });

    // Transferencia real
    $("#sendBtn").click(function () {
      const amount = Number($("#sendAmount").val());

      if (!selectedRecipientEmail) {
        showAlert("Selecciona un contacto.");
        return;
      }

      if (!amount || amount <= 0) {
        showAlert("Monto inválido. Ingresa un número positivo.");
        return;
      }

      if (amount > Number(sender.balance)) {
        showAlert("Saldo insuficiente.");
        return;
      }

      const recipient = getUserByEmail(selectedRecipientEmail);
      if (!recipient) {
        showAlert("El destinatario ya no existe. Vuelve a cargar la agenda.");
        return;
      }

      // 1) Actualizar saldos
      sender.balance = Number(sender.balance) - amount;
      recipient.balance = Number(recipient.balance) + amount;

      // 2) Registrar transacciones en ambos (doble registro)
      const now = new Date().toLocaleString("es-ES");

      sender.transactions.push({
        type: "SEND",
        amount: -amount,
        date: now,
        description: `Envío a ${recipient.email}`
      });

      recipient.transactions.push({
        type: "RECEIVE",
        amount: amount,
        date: now,
        description: `Recibido de ${sender.email}`
      });

      // 3) Persistir
      updateUser(sender);
      updateUser(recipient);

      // 4) UI: confirmación visual
      showAlert("Transferencia realizada con éxito.", "success");
      $("#send-confirmation").text(`Envío realizado: $${amount.toFixed(2)} a ${recipient.email}`);
      $("#sendAmount").val("");
    });
  }

  /* =========================================================
     ÚLTIMOS MOVIMIENTOS (transactions.html)
     - lista dinámica desde transacciones reales
     - filtro por tipo con jQuery (consigna)
  ========================================================= */

  if ($("#txList").length) {
    const user = getCurrentUser();
    if (!user) {
      window.location.href = "login.html";
      return;
    }

    function getTipoTransaccion(tipo) {
      if (tipo === "DEPOSIT") return "Depósito";
      if (tipo === "SEND") return "Transferencia enviada";
      if (tipo === "RECEIVE") return "Transferencia recibida";
      return tipo;
    }

    function mostrarUltimosMovimientos(filtro) {
      $("#txList").empty();

      const list = user.transactions || [];
      const filtered = list.filter(t => (filtro === "ALL" ? true : t.type === filtro));

      if (filtered.length === 0) {
        $("#txList").append(`<li class="list-group-item text-muted">No hay movimientos para este filtro.</li>`);
        return;
      }

      // Mostramos en orden “más reciente arriba”
      filtered.slice().reverse().forEach(t => {
        $("#txList").append(`
          <li class="list-group-item">
            <strong>${getTipoTransaccion(t.type)}</strong>
            <span class="float-right">$${Number(t.amount).toFixed(2)}</span>
            <br>
            <small class="text-muted">${t.description || ""} • ${t.date || ""}</small>
          </li>
        `);
      });
    }

    // Inicial
    mostrarUltimosMovimientos("ALL");

    // Evento filtro
    $("#filter").change(function () {
      mostrarUltimosMovimientos($(this).val());
    });
  }

});

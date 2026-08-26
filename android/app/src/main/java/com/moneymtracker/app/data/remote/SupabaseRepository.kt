package com.moneymtracker.app.data.remote

import com.moneymtracker.app.MoneyTrackerApp
import com.moneymtracker.app.domain.model.*
import io.github.jan.supabase.gotrue.auth
import io.github.jan.supabase.postgrest.from
import io.github.jan.supabase.postgrest.query.Columns
import io.github.jan.supabase.functions.functions
import io.ktor.client.request.*
import io.ktor.client.request.setBody
import io.ktor.http.ContentType
import io.ktor.http.contentType
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

private val json = Json { ignoreUnknownKeys = true; coerceInputValues = true }

class SupabaseRepository {
    private val client get() = MoneyTrackerApp.instance.supabase

    suspend fun getCurrentUserId(): String? = client.auth.currentUserOrNull()?.id

    // Auth
    suspend fun signIn(email: String, password: String) =
        client.auth.signInWith(email = io.github.jan.supabase.gotrue.providers.builtin.Email) {
            this.email = email; this.password = password
        }

    suspend fun signUp(email: String, password: String, fullName: String) =
        client.auth.signUpWith(io.github.jan.supabase.gotrue.providers.builtin.Email) {
            this.email = email; this.password = password
            data { put("full_name", fullName) }
        }

    suspend fun signOut() = client.auth.signOut()

    // Accounts
    suspend fun getAccounts(): List<Account> = client.from("accounts").select().decodeList<Account>()
    suspend fun insertAccount(account: Account) = client.from("accounts").insert(account)
    suspend fun updateAccount(id: String, updates: Map<String, Any>) = client.from("accounts").update(updates) { filter { eq("id", id) } }
    suspend fun deleteAccount(id: String) = client.from("accounts").delete { filter { eq("id", id) } }

    // Categories
    suspend fun getCategories(): List<Category> = client.from("categories").select().decodeList<Category>()
    suspend fun insertCategory(category: Category) = client.from("categories").insert(category)
    suspend fun deleteCategory(id: String) = client.from("categories").delete { filter { eq("id", id) } }

    // Transactions
    suspend fun getTransactions(limit: Int = 100): List<Transaction> =
        client.from("transactions").select(Columns.list("*", "categories(*)", "accounts(*)")) {
            order("transaction_date", io.github.jan.supabase.postgrest.query.Order.DESCENDING)
            limit(limit.toLong())
        }.decodeList<Transaction>()

    suspend fun insertTransaction(transaction: Transaction) = client.from("transactions").insert(transaction)
    suspend fun updateTransaction(id: String, updates: Map<String, Any>) = client.from("transactions").update(updates) { filter { eq("id", id) } }
    suspend fun deleteTransaction(id: String) = client.from("transactions").delete { filter { eq("id", id) } }

    // Budgets
    suspend fun getBudgets(): List<Budget> = client.from("budgets").select(Columns.list("*", "categories(*)")).decodeList<Budget>()
    suspend fun insertBudget(budget: Budget) = client.from("budgets").insert(budget)
    suspend fun deleteBudget(id: String) = client.from("budgets").delete { filter { eq("id", id) } }

    // Goals
    suspend fun getGoals(): List<Goal> = client.from("goals").select().decodeList<Goal>()
    suspend fun insertGoal(goal: Goal) = client.from("goals").insert(goal)
    suspend fun updateGoal(id: String, updates: Map<String, Any>) = client.from("goals").update(updates) { filter { eq("id", id) } }
    suspend fun deleteGoal(id: String) = client.from("goals").delete { filter { eq("id", id) } }

    // Bills
    suspend fun getBills(): List<Bill> = client.from("bills").select(Columns.list("*", "categories(*)")).decodeList<Bill>()
    suspend fun insertBill(bill: Bill) = client.from("bills").insert(bill)
    suspend fun updateBill(id: String, updates: Map<String, Any>) = client.from("bills").update(updates) { filter { eq("id", id) } }
    suspend fun deleteBill(id: String) = client.from("bills").delete { filter { eq("id", id) } }

    // Recurring Transactions
    suspend fun getRecurringTransactions(): List<RecurringTransaction> =
        client.from("recurring_transactions").select(Columns.list("*", "categories(*)", "accounts(*)")).decodeList<RecurringTransaction>()
    suspend fun insertRecurring(rt: RecurringTransaction) = client.from("recurring_transactions").insert(rt)
    suspend fun updateRecurring(id: String, updates: Map<String, Any>) = client.from("recurring_transactions").update(updates) { filter { eq("id", id) } }
    suspend fun deleteRecurring(id: String) = client.from("recurring_transactions").delete { filter { eq("id", id) } }

    // Profile
    suspend fun getProfile(): Profile? = client.from("profiles").select().decodeList<Profile>().firstOrNull()
    suspend fun updateProfile(updates: Map<String, Any>) = client.from("profiles").update(updates)

    // AI Insights
    suspend fun getInsights(): List<AiInsight> = client.from("ai_insights").select().order("created_at", io.github.jan.supabase.postgrest.query.Order.DESCENDING).decodeList<AiInsight>()

    // AI Chat History
    suspend fun getChatHistory(): List<ChatMessage> = client.from("ai_chat_history").select().order("created_at").decodeList<ChatMessage>()

    // Edge Functions
    suspend fun parseTransaction(text: String): String =
        client.functions.invoke("parse-transaction") {
            method = io.ktor.http.HttpMethod.Post
            contentType(ContentType.Application.Json)
            setBody(buildJsonObject { put("text", text) }.toString())
        }.body<String>()

    suspend fun financialAssistant(message: String, history: List<Map<String, String>>): String =
        client.functions.invoke("financial-assistant") {
            method = io.ktor.http.HttpMethod.Post
            contentType(ContentType.Application.Json)
            setBody(buildJsonObject {
                put("message", message)
                put("history", Json.encodeToString(ListSerializer(Map.serializer(String.serializer(), String.serializer())), history))
            }.toString())
        }.body<String>()
}

package com.moneymtracker.app.domain.model

import kotlinx.serialization.Serializable

@Serializable
data class Profile(
    val id: String,
    val full_name: String? = null,
    val avatar_url: String? = null,
    val currency: String = "IDR",
    val created_at: String = ""
)

@Serializable
data class Account(
    val id: String = "",
    val user_id: String = "",
    val name: String = "",
    val type: String = "checking",
    val balance: Double = 0.0,
    val currency: String = "IDR",
    val icon: String = "wallet",
    val is_archived: Boolean = false,
    val created_at: String = ""
)

@Serializable
data class Category(
    val id: String = "",
    val user_id: String? = null,
    val name: String = "",
    val type: String = "expense",
    val icon: String = "tag",
    val color: String = "#6366f1",
    val parent_category_id: String? = null,
    val is_default: Boolean = false
)

@Serializable
data class Transaction(
    val id: String = "",
    val user_id: String = "",
    val account_id: String = "",
    val to_account_id: String? = null,
    val category_id: String? = null,
    val type: String = "expense",
    val amount: Double = 0.0,
    val description: String? = null,
    val tags: List<String> = emptyList(),
    val transaction_date: String = "",
    val receipt_url: String? = null,
    val ai_categorized: Boolean = false,
    val created_at: String = "",
    val categories: Category? = null,
    val accounts: Account? = null
)

@Serializable
data class Budget(
    val id: String = "",
    val user_id: String = "",
    val category_id: String? = null,
    val amount: Double = 0.0,
    val period: String = "monthly",
    val start_date: String = "",
    val end_date: String? = null,
    val alert_threshold_percent: Double = 80.0,
    val categories: Category? = null
)

@Serializable
data class Goal(
    val id: String = "",
    val user_id: String = "",
    val name: String = "",
    val target_amount: Double = 0.0,
    val current_amount: Double = 0.0,
    val target_date: String? = null,
    val icon: String = "target",
    val is_completed: Boolean = false
)

@Serializable
data class Bill(
    val id: String = "",
    val user_id: String = "",
    val name: String = "",
    val amount: Double = 0.0,
    val due_date: String = "",
    val is_paid: Boolean = false,
    val recurrence: String = "monthly",
    val category_id: String? = null,
    val reminder_days_before: Int = 3,
    val categories: Category? = null
)

@Serializable
data class RecurringTransaction(
    val id: String = "",
    val user_id: String = "",
    val account_id: String = "",
    val category_id: String? = null,
    val amount: Double = 0.0,
    val type: String = "expense",
    val description: String? = null,
    val frequency: String = "monthly",
    val next_occurrence: String = "",
    val end_date: String? = null,
    val is_active: Boolean = true,
    val categories: Category? = null,
    val accounts: Account? = null
)

@Serializable
data class AiInsight(
    val id: String = "",
    val user_id: String = "",
    val insight_type: String = "",
    val content: String = "",
    val created_at: String = "",
    val is_read: Boolean = false
)

@Serializable
data class ChatMessage(
    val id: String = "",
    val user_id: String = "",
    val role: String = "",
    val message: String = "",
    val created_at: String = ""
)

import StoreKit
import UIKit

/// Trovino Premium: assinatura auto-renovável pela App Store (StoreKit 2).
/// Produtos (App Store Connect > Assinaturas > grupo "Trovino Premium"):
///   com.vennberg.trovino.premium.mensal  R$ 9,90/mês, 7 dias grátis
///   com.vennberg.trovino.premium.anual   R$ 79,90/ano, 7 dias grátis
/// Lado JS: src/game/premium.js (ações iap-* da NativeBridge).
@MainActor
final class Store {
    static let shared = Store()
    static let ids = ["com.vennberg.trovino.premium.mensal", "com.vennberg.trovino.premium.anual"]

    private(set) var products: [Product] = []
    /// chamado sempre que a assinatura muda (compra, renovação, cancelamento, reembolso)
    var onChange: (([String: Any]) -> Void)?
    private var updates: Task<Void, Never>?

    func start() {
        guard updates == nil else { return }
        updates = Task { [weak self] in
            for await result in Transaction.updates {
                if case .verified(let t) = result { await t.finish() }
                await self?.notify()
            }
        }
        Task { await notify() }
    }

    private func ensureProducts() async {
        if products.isEmpty { products = (try? await Product.products(for: Self.ids)) ?? [] }
    }

    /// [{ id, plan, price, period, monthly?, intro }]
    func catalog() async -> [[String: Any]] {
        await ensureProducts()
        var out: [[String: Any]] = []
        for p in products {
            guard let sub = p.subscription else { continue }
            let annual = sub.subscriptionPeriod.unit == .year
            var d: [String: Any] = [
                "id": p.id,
                "plan": annual ? "anual" : "mensal",
                "price": p.displayPrice,
                "period": annual ? "ano" : "mês",
            ]
            if annual { d["monthly"] = (p.price / 12).formatted(p.priceFormatStyle) }
            let eligible = await sub.isEligibleForIntroOffer
            d["intro"] = eligible && sub.introductoryOffer != nil
            out.append(d)
        }
        return out
    }

    /// 'purchased' | 'cancelled' | 'pending' | 'error'
    func buy(_ id: String) async -> String {
        await ensureProducts()
        guard let product = products.first(where: { $0.id == id }) else { return "error" }
        do {
            let result: Product.PurchaseResult
            if let scene = NativeBridge.topController()?.view.window?.windowScene {
                result = try await product.purchase(confirmIn: scene)
            } else {
                result = try await product.purchase()
            }
            switch result {
            case .success(let verification):
                guard case .verified(let t) = verification else { return "error" }
                await t.finish()
                await notify()
                return "purchased"
            case .userCancelled: return "cancelled"
            case .pending: return "pending"
            @unknown default: return "error"
            }
        } catch {
            return "error"
        }
    }

    func restore() async {
        try? await AppStore.sync()
        await notify()
    }

    func manage() async {
        guard let scene = NativeBridge.topController()?.view.window?.windowScene else { return }
        try? await AppStore.showManageSubscriptions(in: scene)
        await notify()
    }

    /// { active, product?, expires? (ms), trial, willRenew }
    func status() async -> [String: Any] {
        var best: Transaction?
        for await result in Transaction.currentEntitlements {
            guard case .verified(let t) = result, Self.ids.contains(t.productID), t.revocationDate == nil else { continue }
            if let e = t.expirationDate, e < Date() { continue }
            if best == nil || (t.expirationDate ?? .distantFuture) > (best?.expirationDate ?? .distantFuture) { best = t }
        }
        guard let t = best else { return ["active": false, "trial": false, "willRenew": false] }
        var d: [String: Any] = ["active": true, "product": t.productID, "trial": false, "willRenew": true]
        if let e = t.expirationDate { d["expires"] = e.timeIntervalSince1970 * 1000 }
        if #available(iOS 17.2, *) { d["trial"] = t.offer?.type == .introductory }
        await ensureProducts()
        if let p = products.first(where: { $0.id == t.productID }),
           let states = try? await p.subscription?.status,
           let state = states.first,
           case .verified(let info) = state.renewalInfo {
            d["willRenew"] = info.willAutoRenew
        }
        return d
    }

    private func notify() async {
        let s = await status()
        onChange?(s)
    }
}

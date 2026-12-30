import SwiftUI

/// Last search terms, shown while the search field is empty.
struct RecentSearchesView: View {
    let terms: [String]
    let onSelect: (String) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Recent searches")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(Theme.muted)
                .padding(.top, 4)
            ForEach(terms, id: \.self) { term in
                Button {
                    onSelect(term)
                } label: {
                    HStack(spacing: 10) {
                        Image(systemName: "clock.arrow.circlepath")
                            .foregroundStyle(Theme.muted)
                        Text(term)
                            .foregroundStyle(Theme.ink)
                            .lineLimit(1)
                        Spacer(minLength: 0)
                    }
                    .frame(minHeight: 44)
                    .contentShape(.rect)
                }
                .buttonStyle(.plain)
                .accessibilityLabel("Search again for \(term)")
            }
        }
    }
}

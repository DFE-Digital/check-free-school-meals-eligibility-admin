using System.Net;
using CheckYourEligibility.Admin.Boundary.Requests;
using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Moq.Protected;
using Newtonsoft.Json.Linq;

namespace CheckYourEligibility.Admin.Gateways.Tests;

internal class AdminGatewayTests
{
    [Test]
    public async Task PostApplicationExport_SendsFiltersWithoutPagination()
    {
        var handler = new Mock<HttpMessageHandler>();
        handler.Protected()
            .Setup<Task<HttpResponseMessage>>("SendAsync", ItExpr.IsAny<HttpRequestMessage>(),
                ItExpr.IsAny<CancellationToken>())
            .Returns(async (HttpRequestMessage request, CancellationToken cancellationToken) =>
            {
                request.Method.Should().Be(HttpMethod.Post);
                request.RequestUri!.AbsolutePath.Should().Be("/application/export");
                var payload = JObject.Parse(await request.Content!.ReadAsStringAsync(cancellationToken));
                payload.Properties().Select(property => property.Name).Should().Equal("Data");
                payload["Data"]!["LocalAuthority"]!.Value<int>().Should().Be(42);
                payload["Data"]!["Keyword"]!.Value<string>().Should().Be("smith");
                return new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent("{\"data\":[]}") };
            });
        using var client = new HttpClient(handler.Object) { BaseAddress = new Uri("https://localhost") };
        var gateway = new AdminGateway(NullLoggerFactory.Instance, client, new ConfigurationBuilder().Build(),
            new HttpContextAccessor());

        var result = await gateway.PostApplicationExport(new ApplicationRequestSearchData
        {
            LocalAuthority = 42,
            Keyword = "smith"
        });

        result.Data.Should().BeEmpty();
    }
}
